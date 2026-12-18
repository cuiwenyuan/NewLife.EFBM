using System.Collections.Concurrent;
using System.Text;
using EFBM.Core;

namespace EFBM.Web.Logging;

// 📋 生效: instructions=[newlife-global,development] | skills=[project-architecture] | agent=default

/// <summary>按天滚动的文本请求日志（JSONL）：每条上报的磁盘留痕。</summary>
/// <remarks>
/// 为什么是文本文件而不是数据库：设备失败不重发，任何一条都不能丢；文件追加是最不依赖外部组件的落盘方式，
/// 机器只要能写磁盘就能收数据。数据库落库（P3）上线后它继续作为审计与人工补录源。
///
/// 设计要点：
/// ① 每天一个文件 <c>api-yyyyMMdd.log</c>，超过 <c>MaxFileMB</c> 当日切 <c>-002</c>；
/// ② 写入先入内存队列，由唯一的刷盘线程合并成批：一批行一次写出、一次 <c>Flush</c>（<see cref="RequestLogOptions.FlushToDisk"/> 为真时含 fsync），
///    高并发下多条请求共享一次 fsync，避免全局串行逐条 fsync；调用方仍要等本批真正落盘才拿到 <c>true</c>；
/// ③ <b>任何异常都不得抛给调用方</b>——日志坏了不能反过来让接收链路失败，只累计失败计数供 <c>/health</c> 暴露；
/// ④ 只清理本目录、本前缀、超过保留期的 <c>*.log</c>，绝不碰其它文件。
/// </remarks>
public sealed class FileRequestLog : IRequestLog, IRequestLogProbe, IDisposable
{
    private static readonly UTF8Encoding Utf8NoBom = new(false);

    private readonly RequestLogOptions _options;
    private readonly Int64 _maxBytes;
    private readonly ConcurrentQueue<PendingWrite> _pending = new();
    private readonly Object _sync = new();
    private Boolean _draining;
    private Boolean _disposed;

    private FileStream _stream;
    private DateTime _fileDate;
    private Int32 _sequence;
    private Int64 _bytesInFile;
    private String _currentFile;

    private Int64 _written;
    private Int64 _failed;
    private String _lastError;
    private Int64 _lastWriteTicks;

    /// <summary>按宿主内容根目录解析日志目录，避免相对路径随进程工作目录漂移。</summary>
    /// <param name="options">EFBM 配置节。</param>
    /// <param name="environment">宿主环境，提供内容根目录。</param>
    public FileRequestLog(EfbmOptions options, IHostEnvironment environment)
        : this((options ?? throw new ArgumentNullException(nameof(options))).RequestLog ?? new RequestLogOptions(),
              (environment ?? throw new ArgumentNullException(nameof(environment))).ContentRootPath)
    {
    }

    /// <summary>以指定根目录构造，便于测试直接指向临时目录。</summary>
    /// <param name="options">请求日志配置。</param>
    /// <param name="rootPath">相对目录的基准路径（通常是内容根目录）。</param>
    public FileRequestLog(RequestLogOptions options, String rootPath)
    {
        _options = options ?? throw new ArgumentNullException(nameof(options));
        if (String.IsNullOrWhiteSpace(rootPath)) throw new ArgumentNullException(nameof(rootPath));

        // 用官方 PathHelper 合并：绝对路径原样返回，相对路径按当前系统分隔符拼到基准目录，
        // Windows / Linux 的路径差异由它统一处理，不再自己拼 Path.Combine + GetFullPath。
        Directory = PathHelper.CombinePath(rootPath, _options.Directory);
        _maxBytes = Math.Max(1, _options.MaxFileMB) * 1024L * 1024L;

        if (!_options.Enabled) return;

        // 目录建不出来（权限 / 磁盘）不阻断启动：上报仍可走 Redis / 兜底，状态由 /health 暴露
        try
        {
            System.IO.Directory.CreateDirectory(Directory);
            CleanupExpired();
        }
        catch (Exception ex)
        {
            RecordFailure(ex);
        }
    }

    /// <summary>日志目录绝对路径。</summary>
    public String Directory { get; }

    /// <summary>写入一条请求日志。</summary>
    /// <param name="entry">日志条目。</param>
    /// <param name="cancellationToken">取消令牌。</param>
    /// <returns>成功落盘返回 <c>true</c>。</returns>
    public Task<Boolean> WriteAsync(RequestLogEntry entry, CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled || entry == null) return Task.FromResult(false);

        if (cancellationToken.IsCancellationRequested)
        {
            RecordFailure(new OperationCanceledException(cancellationToken));
            return Task.FromResult(false);
        }

        // 序列化与 UTF-8 编码放到调用线程并行做，刷盘线程只做 Write + Flush
        Byte[] payload;
        try
        {
            var line = entry.ToJson(_options.IncludeRaw);
            var count = Utf8NoBom.GetByteCount(line);
            payload = new Byte[count + 1];
            Utf8NoBom.GetBytes(line, 0, line.Length, payload, 0);
            payload[count] = (Byte)'\n';
        }
        catch (Exception ex)
        {
            RecordFailure(ex);
            return Task.FromResult(false);
        }

        var item = new PendingWrite(payload);
        var start = false;
        lock (_sync)
        {
            if (_disposed)
            {
                RecordFailure(new ObjectDisposedException(nameof(FileRequestLog)));
                return Task.FromResult(false);
            }

            _pending.Enqueue(item);
            if (!_draining)
            {
                _draining = true;
                start = true;
            }
        }

        if (start) DrainPending();

        return item.Completion.Task;
    }

    /// <summary>读取运行状态；不抛异常。</summary>
    /// <returns>状态快照。</returns>
    public RequestLogStatus GetStatus()
    {
        var ticks = Interlocked.Read(ref _lastWriteTicks);

        return new RequestLogStatus
        {
            Enabled = _options.Enabled,
            Directory = Directory,
            CurrentFile = _currentFile,
            Written = Interlocked.Read(ref _written),
            Failed = Interlocked.Read(ref _failed),
            LastError = _lastError,
            LastWriteAt = ticks > 0 ? new DateTime(ticks, DateTimeKind.Utc) : default,
        };
    }

    /// <summary>刷盘循环：把当前队列里的所有待写行合并成一批写出并完成各自等待；仅由抢占到 <c>_draining</c> 的调用线程执行。</summary>
    private void DrainPending()
    {
        while (true)
        {
            var batch = new List<PendingWrite>();
            while (_pending.TryDequeue(out var item)) batch.Add(item);

            if (batch.Count == 0)
            {
                lock (_sync)
                {
                    // 必须在锁内二次确认：若空判断与清标志之间又有新行入队，会丢失唤醒
                    if (_pending.IsEmpty)
                    {
                        _draining = false;
                        Monitor.PulseAll(_sync);
                        return;
                    }
                }

                continue;
            }

            try
            {
                WriteBatch(batch);
                Interlocked.Add(ref _written, batch.Count);
                Interlocked.Exchange(ref _lastWriteTicks, DateTime.UtcNow.Ticks);
                foreach (var item in batch) item.Completion.TrySetResult(true);
            }
            catch (Exception ex)
            {
                // 句柄可能已处于半写状态：关掉让下一批重新打开并按文件真实长度继续
                CloseWriter();
                RecordFailure(ex, batch.Count);
                foreach (var item in batch) item.Completion.TrySetResult(false);
            }
        }
    }

    /// <summary>把一批已编码好的行一次写入文件并刷新；<see cref="RequestLogOptions.FlushToDisk"/> 为真时含 fsync。</summary>
    /// <param name="batch">待写批次。</param>
    private void WriteBatch(List<PendingWrite> batch)
    {
        EnsureWriter();

        foreach (var item in batch)
        {
            _stream.Write(item.Payload, 0, item.Payload.Length);
            _bytesInFile += item.Payload.Length;
        }

        _stream.Flush(_options.FlushToDisk);
    }

    /// <summary>按日期与大小切换文件；仅在刷盘线程内调用。</summary>
    private void EnsureWriter()
    {
        var today = DateTime.Now.Date;
        var rollByDate = _stream == null || today != _fileDate;
        var rollBySize = !rollByDate && _bytesInFile >= _maxBytes;

        if (!rollByDate && !rollBySize) return;

        if (rollByDate)
        {
            _fileDate = today;
            _sequence = 1;
        }
        else
        {
            _sequence++;
        }

        Open();
    }

    /// <summary>打开当前序号对应的文件。</summary>
    private void Open()
    {
        CloseWriter();

        System.IO.Directory.CreateDirectory(Directory);

        var name = _sequence <= 1
            ? $"{_options.FileNamePrefix}-{_fileDate:yyyyMMdd}.log"
            : $"{_options.FileNamePrefix}-{_fileDate:yyyyMMdd}-{_sequence:000}.log";
        var path = Path.Combine(Directory, name);

        _stream = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite, 64 * 1024, FileOptions.None);
        _bytesInFile = _stream.Length;
        _currentFile = path;

        CleanupExpired();
    }

    /// <summary>清理超过保留期的日志文件；只处理本目录、本前缀的 <c>.log</c>。</summary>
    private void CleanupExpired()
    {
        if (_options.RetentionDays <= 0) return;

        var deadline = DateTime.UtcNow.AddDays(-_options.RetentionDays);
        foreach (var file in System.IO.Directory.EnumerateFiles(Directory, $"{_options.FileNamePrefix}-*.log"))
        {
            if (String.Equals(file, _currentFile, StringComparison.OrdinalIgnoreCase)) continue;

            try
            {
                if (File.GetLastWriteTimeUtc(file) < deadline) File.Delete(file);
            }
            catch
            {
                // 单个旧文件删不掉（被占用 / 权限）不影响写入，下次再试
            }
        }
    }

    /// <summary>记录一次写入失败，供健康检查与告警使用。</summary>
    /// <param name="ex">异常。</param>
    private void RecordFailure(Exception ex) => RecordFailure(ex, 1);

    /// <summary>记录一批写入失败，供健康检查与告警使用。</summary>
    /// <param name="ex">异常。</param>
    /// <param name="failures">本批失败的条数。</param>
    private void RecordFailure(Exception ex, Int32 failures)
    {
        Interlocked.Add(ref _failed, failures);
        _lastError = $"{ex.GetType().Name}: {ex.Message}";
    }

    /// <summary>关闭当前文件句柄。</summary>
    private void CloseWriter()
    {
        try { _stream?.Dispose(); } catch { /* 关闭失败不影响后续重建 */ }

        _stream = null;
    }

    /// <summary>释放文件句柄。</summary>
    public void Dispose()
    {
        lock (_sync)
        {
            while (_draining) Monitor.Wait(_sync, 100);
            if (_disposed) return;

            _disposed = true;
            CloseWriter();
        }
    }

    /// <summary>排队中的一条待写日志：已编码为含换行的 UTF-8 字节。</summary>
    private sealed class PendingWrite
    {
        /// <summary>构造待写项。</summary>
        /// <param name="payload">含结尾换行的 UTF-8 字节。</param>
        public PendingWrite(Byte[] payload)
        {
            Payload = payload;
            Completion = new TaskCompletionSource<Boolean>(TaskCreationOptions.RunContinuationsAsynchronously);
        }

        /// <summary>待写入字节（含 <c>\n</c>）。</summary>
        public Byte[] Payload { get; }

        /// <summary>落盘结果：成功 <c>true</c>，失败 <c>false</c>。</summary>
        public TaskCompletionSource<Boolean> Completion { get; }
    }
}
