using System.Collections.Concurrent;
using System.Net;
using System.Security.Cryptography;
using System.Text;

namespace EFBM.Core;

// 📋 生效: instructions=[newlife-global,development] | skills=[project-architecture] | agent=default

/// <summary>访问控制与请求签名的纯函数实现：IP 白名单、HMAC 签名、定长时间比较（AUTH-4b）。</summary>
/// <remarks>
/// 放在 <see cref="EFBM.Core"/> 而不是控制器里，是因为这些逻辑全是「差一位就全放行 / 全拒绝」的类型：
/// 写在控制器里只能靠手工 curl 验证，写在这里可以逐条覆盖（CIDR 边界、时间窗、签名篡改）。
///
/// IP 白名单语义：<b>空清单表示不限制</b>，一旦配置了规则就只放行命中的地址。
/// 规则支持精确地址、CIDR（<c>10.0.0.0/8</c>）与通配 <c>*</c>；IPv4 与 IPv6 都按字节前缀比较。
/// 反向代理后的真实地址由调用方决定（可信代理由 <c>EFBM:TrustForwardedHeaders</c> 控制）。
///
/// HMAC 语义：<c>X-Timestamp</c> 为 Unix 秒，签名 = <c>hex(HMAC-SHA256(secret, timestamp + "\n" + body))</c>。
/// 把时间戳拼进签名（而不是只签 body）是为了让重放窗口可判定；时间窗外的请求一律拒绝。
/// </remarks>
public static class AccessPolicy
{
    /// <summary>默认 HMAC 时间窗（秒）：允许设备与服务器之间最多 5 分钟时钟偏差。</summary>
    public const Int32 DefaultHmacWindowSeconds = 300;

    private static readonly ConcurrentDictionary<String, IpRule[]> _ruleCache = new(StringComparer.Ordinal);

    /// <summary>判断来源 IP 是否命中白名单。</summary>
    /// <param name="ip">来源 IP 字符串，可为空。</param>
    /// <param name="rules">白名单规则；为空或 <c>null</c> 表示不限制。</param>
    /// <returns>放行返回 <c>true</c>。</returns>
    public static Boolean IsIpAllowed(String ip, IEnumerable<String> rules)
    {
        var list = Normalize(rules);
        if (list.Length == 0) return true;

        return MatchIp(ip, CompileRules(list));
    }

    /// <summary>判断来源 IP 是否命中配置字符串形态的白名单（规则编译结果按配置原串缓存）。</summary>
    /// <param name="ip">来源 IP 字符串，可为空。</param>
    /// <param name="rules">配置里的原始白名单文本，逗号 / 分号 / 换行分隔；为空表示不限制。</param>
    /// <returns>放行返回 <c>true</c>。</returns>
    /// <remarks>
    /// 接收热路径每个请求都会调用：规则串是启动后不变的配置，缓存编译结果后单次判断只做一次 IP 解析与字节比较。
    /// </remarks>
    public static Boolean IsIpAllowedByConfig(String ip, String rules)
    {
        if (String.IsNullOrWhiteSpace(rules)) return true;

        var set = _ruleCache.GetOrAdd(rules, static key =>
        {
            var list = ParseList(key);
            return list.Length == 0 ? Array.Empty<IpRule>() : CompileRules(list);
        });
        if (set.Length == 0) return true;

        return MatchIp(ip, set);
    }

    /// <summary>从 <c>X-Forwarded-For</c> 中取可信代理追加的最右侧地址。</summary>
    /// <param name="forwardedFor">请求头原值，形如 <c>客户端伪造值, 可信代理追加的真实客户端</c>。</param>
    /// <returns>最右侧非空地址；请求头为空返回 <c>null</c>。</returns>
    /// <remarks>
    /// 不能取首段：设备或客户端可自带 <c>X-Forwarded-For: 10.0.0.1</c>，反代默认在右侧追加真实来源，
    /// 取首段等于让攻击者用一行请求头绕过 IP 白名单；最右侧才是离服务端最近的可信代理写入的那一跳。
    /// </remarks>
    public static String ResolveForwardedIp(String forwardedFor)
    {
        if (String.IsNullOrWhiteSpace(forwardedFor)) return null;

        var parts = forwardedFor.Split(',');
        for (var i = parts.Length - 1; i >= 0; i--)
        {
            var value = parts[i].Trim();
            if (value.Length > 0) return value;
        }

        return null;
    }

    /// <summary>把配置里的逗号 / 分号 / 换行分隔清单拆成规则数组并去掉空白项。</summary>
    /// <param name="value">原始配置值。</param>
    /// <returns>规则数组；无有效项时返回空数组。</returns>
    public static String[] ParseList(String value)
    {
        if (String.IsNullOrWhiteSpace(value)) return Array.Empty<String>();

        return value.Split([',', ';', '\n', '\r'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(e => e.Length > 0)
            .ToArray();
    }

    /// <summary>计算请求签名。</summary>
    /// <param name="secret">密钥（设备 AppSecret）。</param>
    /// <param name="timestamp">Unix 秒字符串。</param>
    /// <param name="body">请求体原文。</param>
    /// <returns>小写十六进制签名。</returns>
    public static String ComputeSignature(String secret, String timestamp, String body)
    {
        if (secret == null) throw new ArgumentNullException(nameof(secret));

        var payload = Encoding.UTF8.GetBytes((timestamp ?? String.Empty) + "\n" + (body ?? String.Empty));
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        return Convert.ToHexString(hmac.ComputeHash(payload)).ToLowerInvariant();
    }

    /// <summary>校验请求签名与时间窗。</summary>
    /// <param name="secret">密钥。</param>
    /// <param name="timestamp">请求头里的 Unix 秒。</param>
    /// <param name="body">请求体原文。</param>
    /// <param name="signature">请求头里的签名。</param>
    /// <param name="windowSeconds">允许的时间偏差秒数；<c>≤0</c> 取默认值。</param>
    /// <param name="now">当前时间；测试可注入。</param>
    /// <returns>通过返回 <c>true</c>。</returns>
    public static Boolean VerifySignature(String secret, String timestamp, String body, String signature, Int32 windowSeconds = DefaultHmacWindowSeconds, DateTime? now = null)
    {
        if (String.IsNullOrEmpty(secret) || String.IsNullOrEmpty(timestamp) || String.IsNullOrEmpty(signature)) return false;
        if (!Int64.TryParse(timestamp, out var seconds)) return false;

        var window = windowSeconds <= 0 ? DefaultHmacWindowSeconds : windowSeconds;
        var current = (now ?? DateTime.UtcNow).ToUniversalTime();
        var sent = DateTimeOffset.FromUnixTimeSeconds(seconds).UtcDateTime;
        if (Math.Abs((current - sent).TotalSeconds) > window) return false;

        var expected = ComputeSignature(secret, timestamp, body);
        return SecureEquals(expected, signature.Trim());
    }

    /// <summary>定长时间字符串比较，避免通过响应耗时逐字符猜测密钥。</summary>
    /// <param name="expected">期望值。</param>
    /// <param name="actual">实际值。</param>
    /// <returns>一致返回 <c>true</c>。</returns>
    public static Boolean SecureEquals(String expected, String actual)
    {
        if (expected == null || actual == null) return false;

        var leftLength = Encoding.UTF8.GetByteCount(expected);
        var rightLength = Encoding.UTF8.GetByteCount(actual);
        if (leftLength != rightLength) return false;
        if (leftLength == 0) return true;

        // 密钥 / 签名通常很短：栈上编码，避免每次比较分配两份字节数组；超长输入回退堆分配
        if (leftLength <= 256)
        {
            Span<Byte> left = stackalloc Byte[leftLength];
            Span<Byte> right = stackalloc Byte[leftLength];
            Encoding.UTF8.GetBytes(expected, left);
            Encoding.UTF8.GetBytes(actual, right);
            return CryptographicOperations.FixedTimeEquals(left, right);
        }

        var expectedBytes = Encoding.UTF8.GetBytes(expected);
        var actualBytes = Encoding.UTF8.GetBytes(actual);
        return CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes);
    }

    /// <summary>判断 Redis 地址是否落在私网 / 环回 / 链路本地范围内（外网部署不允许公网 Redis）。</summary>
    /// <param name="host">主机名或 IP，可带端口与 IPv6 方括号。</param>
    /// <returns>私网返回 <c>true</c>；主机名解析失败时返回 <c>true</c> 并交由调用方告警，避免 DNS 抖动导致启动失败。</returns>
    public static Boolean IsPrivateHost(String host)
    {
        if (String.IsNullOrWhiteSpace(host)) return true;

        var name = host.Trim();
        if (name.StartsWith('['))
        {
            // [::1]:6379 形式
            var end = name.IndexOf(']');
            if (end > 0) name = name[1..end];
        }
        else if (name.Count(c => c == ':') == 1)
        {
            // host:port 形式；IPv6 不带方括号时有多个冒号，不做端口拆分
            name = name[..name.IndexOf(':')];
        }

        name = name.Trim();
        if (String.Equals(name, "localhost", StringComparison.OrdinalIgnoreCase)) return true;
        if (IPAddress.TryParse(name, out var address)) return IsPrivateAddress(Normalize(address));

        try
        {
            var addresses = Dns.GetHostAddresses(name);
            if (addresses.Length == 0) return true;
            return addresses.All(e => IsPrivateAddress(Normalize(e)));
        }
        catch (Exception)
        {
            // 解析不了就交给 Redis 连接阶段报错；这里不因为 DNS 不可用而拒绝启动
            return true;
        }
    }

    /// <summary>判断单个地址是否私网 / 环回 / 链路本地。</summary>
    /// <param name="address">已归一化的地址。</param>
    /// <returns>私网返回 <c>true</c>。</returns>
    public static Boolean IsPrivateAddress(IPAddress address)
    {
        if (address == null) return true;
        if (IPAddress.IsLoopback(address)) return true;

        if (address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork)
        {
            var b = address.GetAddressBytes();
            return b[0] switch
            {
                10 => true,
                127 => true,
                169 => b[1] == 254,
                172 => b[1] >= 16 && b[1] <= 31,
                192 => b[1] == 168,
                _ => b[0] == 0,
            };
        }

        var bytes = address.GetAddressBytes();
        // fe80::/10 链路本地、fc00::/7 唯一本地地址、::1 环回
        if (address.Equals(IPAddress.IPv6Loopback)) return true;
        if ((bytes[0] & 0xFE) == 0xFC) return true;
        if (bytes[0] == 0xFE && (bytes[1] & 0xC0) == 0x80) return true;
        return false;
    }

    /// <summary>判断来源 IP 是否命中已编译规则集合。</summary>
    /// <param name="ip">来源 IP 字符串。</param>
    /// <param name="rules">已编译规则集合（空集合表示不限制）。</param>
    /// <returns>命中返回 <c>true</c>。</returns>
    private static Boolean MatchIp(String ip, IpRule[] rules)
    {
        if (rules.Length == 0) return true;

        if (String.IsNullOrWhiteSpace(ip)) return false;
        if (!IPAddress.TryParse(ip.Trim(), out var address)) return false;
        var bytes = Normalize(address).GetAddressBytes();

        foreach (var rule in rules)
        {
            if (rule.AllowAll) return true;
            if (rule.Match(bytes)) return true;
        }

        return false;
    }

    /// <summary>把规则文本一次性编译为字节前缀比较器，非法规则直接忽略。</summary>
    /// <param name="rules">规则文本数组。</param>
    /// <returns>编译后的规则数组。</returns>
    private static IpRule[] CompileRules(String[] rules)
    {
        var list = new List<IpRule>(rules.Length);
        foreach (var rule in rules)
        {
            if (rule == "*")
            {
                list.Add(new IpRule { AllowAll = true });
                continue;
            }

            // 非法规则也占一个永不命中的位置：配置了白名单但规则全写错时必须拒绝，不能退化成「空清单 = 不限制」
            var index = rule.IndexOf('/');
            if (index < 0)
            {
                if (IPAddress.TryParse(rule, out var single))
                    list.Add(new IpRule { Bytes = Normalize(single).GetAddressBytes(), Prefix = -1 });
                else
                    list.Add(new IpRule { Prefix = -1 });
                continue;
            }

            if (!IPAddress.TryParse(rule[..index], out var network)
                || !Int32.TryParse(rule[(index + 1)..], out var prefix))
            {
                list.Add(new IpRule { Prefix = -1 });
                continue;
            }

            var networkBytes = Normalize(network).GetAddressBytes();
            if (prefix < 0 || prefix > networkBytes.Length * 8)
            {
                list.Add(new IpRule { Prefix = -1 });
                continue;
            }
            list.Add(new IpRule { Bytes = networkBytes, Prefix = prefix });
        }

        return list.ToArray();
    }

    /// <summary>IPv4 映射到 IPv6 的地址还原成 IPv4，避免同一台机器因两种写法被判成两条。</summary>
    private static IPAddress Normalize(IPAddress address) =>
        address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address;

    private static String[] Normalize(IEnumerable<String> rules) =>
        rules == null ? Array.Empty<String>() : rules.Where(e => !String.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).ToArray();

    /// <summary>单条已编译的白名单规则：通配、精确地址或 CIDR 前缀。</summary>
    private sealed class IpRule
    {
        /// <summary>是否通配 <c>*</c>。</summary>
        public Boolean AllowAll { get; init; }

        /// <summary>网络地址字节；<c>null</c> 表示通配。</summary>
        public Byte[] Bytes { get; init; }

        /// <summary>前缀位数；<c>-1</c> 表示精确地址匹配。</summary>
        public Int32 Prefix { get; init; }

        /// <summary>判断地址字节是否命中本规则。</summary>
        /// <param name="address">已归一化的地址字节。</param>
        /// <returns>命中返回 <c>true</c>。</returns>
        public Boolean Match(Byte[] address)
        {
            if (Bytes == null || address == null || Bytes.Length != address.Length) return false;
            if (Prefix < 0) return Bytes.AsSpan().SequenceEqual(address);

            var fullBytes = Prefix / 8;
            for (var i = 0; i < fullBytes; i++)
            {
                if (Bytes[i] != address[i]) return false;
            }

            var remainingBits = Prefix % 8;
            if (remainingBits == 0) return true;

            var mask = (Byte)(0xFF << (8 - remainingBits));
            return (Bytes[fullBytes] & mask) == (address[fullBytes] & mask);
        }
    }
}
