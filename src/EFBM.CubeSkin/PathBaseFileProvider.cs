using System.Text;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Primitives;

namespace EFBM.CubeSkin;

/// <summary>
/// 后台 SPA 静态资源提供者装饰器：给 index.html 注入运行时 baseUrl，支持把站点挂在虚拟目录（如 IIS 的 /efbm）。
/// </summary>
/// <remarks>
/// 为什么不在构建期写死 <c>base</c>：同一份发布包要同时支持域名根部署与 IIS 虚拟目录部署，
/// 构建期常量做不到「一套产物、两种挂载」。官方前端已支持 <c>window._CUBE_CONFIG_</c> 运行时配置，
/// 这里只在返回首页时注入这个值——静态资源与 API 请求分别由 Vite 的相对路径与
/// <c>resolveRequestUrl</c> 自动带上前缀，无需改动上游基座文件。
///
/// 服务端 <c>UsePathBase</c> 负责剥离请求前缀，本装饰器负责让浏览器发出的地址带上前缀，两者缺一不可。
/// 只拦截 <c>index.html</c>，其余资源（JS / CSS / favicon）原样转发给内层提供者。
/// </remarks>
/// <param name="inner">当前皮肤的嵌入式文件提供者。</param>
/// <param name="pathBase">站点挂载路径，如 <c>/efbm</c>；为空时不注入。</param>
public sealed class PathBaseFileProvider : IFileProvider
{
    private readonly IFileProvider _inner;
    private readonly String _baseUrl;

    /// <summary>需要注入的配置脚本模板。用占位符拼接而非 String.Format，避免 JS 对象字面量的花括号被当格式项。</summary>
    private const String ConfigScriptHead = "<script>window._CUBE_CONFIG_=Object.assign(window._CUBE_CONFIG_||{},";
    private const String ConfigScriptTail = "});</script>";

    /// <summary>实例化装饰器。</summary>
    /// <param name="inner">当前皮肤的嵌入式文件提供者。</param>
    /// <param name="pathBase">站点挂载路径，如 <c>/efbm</c>；为空时不注入。</param>
    public PathBaseFileProvider(IFileProvider inner, String pathBase)
    {
        _inner = inner ?? throw new ArgumentNullException(nameof(inner));

        // 统一成「/efbm」形式：去首尾斜杠再补一个，避免 //efbm 或 efbm/ 这类拼接错位
        if (String.IsNullOrWhiteSpace(pathBase)) _baseUrl = "";
        else _baseUrl = "/" + pathBase.Trim().Trim('/');
    }

    /// <summary>获取文件信息；首页以装饰器包装，其余原样转发。</summary>
    /// <param name="subpath">相对路径。</param>
    /// <returns>文件信息。</returns>
    public IFileInfo GetFileInfo(String subpath)
    {
        var info = _inner.GetFileInfo(subpath);
        if (String.IsNullOrEmpty(_baseUrl) || info == null || !info.Exists) return info;

        // MapFallbackToFile 传入的 subpath 可能带前导斜杠（/index.html），
        // 而 CubeEmbeddedFileProvider 内部会自行去掉它。这里按去斜杠后的名字判断，
        // 否则首页不会被装饰，虚拟目录下页面照常白屏。
        var name = subpath?.TrimStart('/', '\\');
        if (!String.Equals(name, "index.html", StringComparison.OrdinalIgnoreCase)) return info;

        return new IndexFileInfo(info, _baseUrl);
    }

    /// <summary>转发目录枚举。</summary>
    /// <param name="subpath">相对路径。</param>
    /// <returns>目录内容。</returns>
    public IDirectoryContents GetDirectoryContents(String subpath) => _inner.GetDirectoryContents(subpath);

    /// <summary>转发变更监视。</summary>
    /// <param name="filter">过滤器。</param>
    /// <returns>变更令牌。</returns>
    public IChangeToken Watch(String filter) => _inner.Watch(filter);

    /// <summary>包装首页文件内容：在 head 结束前注入 baseUrl 配置脚本。</summary>
    private sealed class IndexFileInfo : IFileInfo
    {
        private readonly IFileInfo _inner;
        private readonly Byte[] _content;

        /// <summary>实例化首页文件信息。</summary>
        /// <param name="inner">原始文件信息。</param>
        /// <param name="baseUrl">站点挂载路径。</param>
        public IndexFileInfo(IFileInfo inner, String baseUrl)
        {
            _inner = inner;

            // baseUrl 已经过归一化，只含字母数字与 /，这里再做一次转义兜底
            var safe = baseUrl.Replace("\\", "\\\\").Replace("\"", "\\\"");
            var script = ConfigScriptHead +
                "{request:Object.assign((window._CUBE_CONFIG_||{}).request||{},{baseUrl:\"" + safe + "\"})}" +
                ConfigScriptTail;

            String html;
            using (var stream = inner.CreateReadStream())
            using (var reader = new StreamReader(stream, Encoding.UTF8, detectEncodingFromByteOrderMarks: true))
                html = reader.ReadToEnd();

            // 静态资源引用在构建期写成绝对路径（src="/assets/x.js"）。虚拟目录下浏览器会按
            // 域名根请求，IIS 里落到别的站点而 404。这里给这些根路径引用补上前缀；
            // 只匹配 src/href 属性的引号开头，避免误改 JS 里的普通字符串。
            html = RewriteRootUrls(html, baseUrl);

            // 在 </head> 前插入脚本，确保配置早于应用入口脚本执行
            var index = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
            html = index >= 0 ? html.Insert(index, script) : script + html;

            // 静态文件中间件用 Length 设置 Content-Length，不能返回 -1，构造时就算好
            _content = Encoding.UTF8.GetBytes(html);
        }

        /// <summary>是否物理文件，嵌入资源始终为 false。</summary>
        public Boolean Exists => _inner.Exists;

        /// <summary>逻辑名称。</summary>
        public String Name => _inner.Name;

        /// <summary>展示名称。</summary>
        public String PhysicalPath => null;

        /// <summary>注入后内容的真实字节长度，供静态文件中间件设置 Content-Length。</summary>
        public Int64 Length => _content.Length;

        /// <summary>最后修改时间。</summary>
        public DateTimeOffset LastModified => _inner.LastModified;

        /// <summary>是否目录，首页是文件。</summary>
        public Boolean IsDirectory => false;

        /// <summary>读取注入后的首页字节流。</summary>
        /// <returns>内存流。</returns>
        public Stream CreateReadStream() => new MemoryStream(_content, writable: false);

        /// <summary>给首页里以 / 开头的资源引用补上站点前缀。</summary>
        /// <param name="html">原始首页。</param>
        /// <param name="baseUrl">归一化后的前缀，如 <c>/efbm</c>。</param>
        /// <returns>改写后的首页。</returns>
        private static String RewriteRootUrls(String html, String baseUrl)
        {
            foreach (var attr in new[] { "src=\"/", "href=\"/" })
            {
                var replacement = attr.Substring(0, attr.Length - 1) + baseUrl + "/";
                html = html.Replace(attr, replacement, StringComparison.OrdinalIgnoreCase);
            }

            return html;
        }
    }
}
