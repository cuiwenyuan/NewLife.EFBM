using System.Diagnostics;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text.Json;

namespace EFBM.DeviceApiTester;

/// <summary>主界面：左侧接口树，右侧请求编辑与响应，底部完整日志。</summary>
public sealed class MainForm : Form
{
    private readonly AppConfig _config = ConfigStore.Load();
    private readonly Dictionary<String, TextBox> _paramBoxes = new(StringComparer.OrdinalIgnoreCase);
    private List<EndpointDefinition> _endpoints = [];
    private EndpointDefinition _current;

    private TreeView _tree = null!;
    private SplitContainer _workspaceSplit = null!;
    private SplitContainer _requestSplit = null!;
    private ComboBox _endpointCombo = null!;
    private Boolean _syncingSelection;
    private TextBox _baseUrlBox = null!;
    private TextBox _appKeyBox = null!;
    private TextBox _appSecretBox = null!;
    private TextBox _keyHeaderBox = null!;
    private TextBox _secretHeaderBox = null!;
    private TextBox _timeoutBox = null!;
    private CheckBox _includeCredentialBox = null!;
    private Label _titleLabel = null!;
    private Label _summaryLabel = null!;
    private TextBox _urlBox = null!;
    private TableLayoutPanel _paramPanel = null!;
    private TextBox _bodyBox = null!;
    private TextBox _responseBox = null!;
    private TextBox _curlBox = null!;
    private TextBox _logBox = null!;
    private Button _sendButton = null!;
    private ToolStripStatusLabel _statusLabel = null!;

    /// <summary>从程序集元数据读取版本号（发版时由 -p:Version 注入完整 NewLife 版本号）。</summary>
    private static String AppVersion
    {
        get
        {
            var raw = Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
                ?? Assembly.GetExecutingAssembly().GetName().Version?.ToString()
                ?? "0.0.0";
            var plus = raw.IndexOf('+');
            return plus > 0 ? raw[..plus] : raw;
        }
    }

    public MainForm()
    {
        Text = $"EFBM · 折盒机接口调试客户端  v{AppVersion}";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(1080, 720);
        Size = new Size(1320, 860);
        BuildUi();
        LoadEndpoints();
        Shown += (_, _) => ApplySplitterDistances();
    }

    /// <summary>
    /// 布局完成后再设置分隔条位置：构造期间控件 Width 还是默认值(150)，
    /// 提前设置 SplitterDistance 会触发「必须在 Panel1MinSize 和 Width - Panel2MinSize 之间」异常。
    /// </summary>
    private void ApplySplitterDistances()
    {
        if (_workspaceSplit.Width > 330 + 520 + 40)
        {
            _workspaceSplit.Panel2MinSize = 520;
            _workspaceSplit.SplitterDistance = Math.Min(330, _workspaceSplit.Width - 520);
        }

        if (_requestSplit.Height > 400 + 120 + 40)
            _requestSplit.SplitterDistance = Math.Min(400, _requestSplit.Height - 160);
    }

    private void BuildUi()
    {
        var root = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 4, Padding = new Padding(10) };
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 170));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 160));
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 26));
        Controls.Add(root);

        root.Controls.Add(BuildConfigPanel(), 0, 0);
        root.Controls.Add(BuildWorkspace(), 0, 1);
        root.Controls.Add(BuildLogPanel(), 0, 2);

        var status = new StatusStrip { Dock = DockStyle.Fill };
        _statusLabel = new ToolStripStatusLabel { Spring = true, Text = $"配置位置：{ConfigStore.ConfigPath}" };
        status.Items.Add(_statusLabel);
        status.Items.Add(new ToolStripStatusLabel { Text = $"版本 v{AppVersion}", ForeColor = SystemColors.GrayText });
        root.Controls.Add(status, 0, 3);
    }

    private Control BuildConfigPanel()
    {
        var group = new GroupBox
        {
            Text = "设备地址与认证（与 EFBM 服务端同一套 AppKey / AppSecret；密钥本机 DPAPI 加密保存）",
            Dock = DockStyle.Fill
        };
        var grid = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 4, RowCount = 4, Padding = new Padding(8, 4, 8, 4) };
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 92));
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 330));
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 108));
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        for (var r = 0; r < 4; r++) grid.RowStyles.Add(new RowStyle(SizeType.Absolute, r == 3 ? 36 : 30));
        group.Controls.Add(grid);

        _baseUrlBox = AddConfigRow(grid, 0, "设备地址", _config.BaseUrl, 330);
        _appKeyBox = AddConfigRow(grid, 0, "AppKey", _config.AppKey, 330, 2);
        _appSecretBox = AddConfigRow(grid, 1, "AppSecret", _config.AppSecret, 220);
        _appSecretBox.PasswordChar = '●';
        _timeoutBox = AddConfigRow(grid, 1, "超时(秒)", _config.TimeoutSeconds.ToString(), 70, 2);
        _keyHeaderBox = AddConfigRow(grid, 2, "Key 头名", _config.AppKeyHeader, 150);
        _secretHeaderBox = AddConfigRow(grid, 2, "Secret 头名", _config.AppSecretHeader, 150, 2);

        _includeCredentialBox = new CheckBox { Text = "cURL 默认含真实凭据", Checked = _config.IncludeCredentialInCurl, Anchor = AnchorStyles.Left };
        var save = new Button { Text = "保存配置", Width = 100, Anchor = AnchorStyles.Left };
        save.Click += (_, _) => SaveConfigFromUi();
        var openLog = new Button { Text = "打开日志目录", Width = 110, Anchor = AnchorStyles.Left };
        openLog.Click += (_, _) => OpenLogFolder();
        var buttonPanel = new FlowLayoutPanel
        {
            Dock = DockStyle.Fill,
            FlowDirection = FlowDirection.LeftToRight,
            Padding = new Padding(2, 2, 0, 0)
        };
        _includeCredentialBox.Margin = new Padding(0, 5, 12, 0);
        save.Margin = new Padding(0, 2, 8, 0);
        openLog.Margin = new Padding(0, 2, 8, 0);
        buttonPanel.Controls.Add(_includeCredentialBox);
        buttonPanel.Controls.Add(save);
        buttonPanel.Controls.Add(openLog);
        grid.Controls.Add(buttonPanel, 0, 3);
        grid.SetColumnSpan(buttonPanel, 4);
        return group;
    }

    private static TextBox AddConfigRow(TableLayoutPanel grid, Int32 row, String label, String value, Int32 width, Int32 pair = 1)
    {
        var labelColumn = pair == 1 ? 0 : 2;
        var valueColumn = pair == 1 ? 1 : 3;
        var labelControl = new Label { Text = label, Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleRight };
        grid.Controls.Add(labelControl, labelColumn, row);
        var box = new TextBox { Text = value, Dock = DockStyle.Fill, Margin = new Padding(3, 3, 8, 3) };
        grid.Controls.Add(box, valueColumn, row);
        return box;
    }

    private Control BuildWorkspace()
    {
        _workspaceSplit = new SplitContainer { Dock = DockStyle.Fill, Orientation = Orientation.Vertical };
        _workspaceSplit.Panel1.Controls.Add(BuildTree());
        _workspaceSplit.Panel2.Controls.Add(BuildRequestResponse());
        return _workspaceSplit;
    }

    private Control BuildTree()
    {
        var panel = new Panel { Dock = DockStyle.Fill };
        var label = new Label
        {
            Text = "接口选择（下拉框或下方分组树）",
            Dock = DockStyle.Top,
            Height = 24,
            TextAlign = ContentAlignment.MiddleLeft,
            ForeColor = SystemColors.GrayText
        };
        _endpointCombo = new ComboBox
        {
            Dock = DockStyle.Top,
            DropDownStyle = ComboBoxStyle.DropDownList,
            Height = 28,
            Font = new Font("Microsoft YaHei UI", 9F)
        };
        _endpointCombo.SelectedIndexChanged += (_, _) =>
        {
            if (_syncingSelection || _endpointCombo.SelectedItem is not EndpointDefinition ep) return;
            _syncingSelection = true;
            try { SelectTreeNode(ep); ShowEndpoint(ep); }
            finally { _syncingSelection = false; }
        };

        _tree = new TreeView
        {
            Dock = DockStyle.Fill,
            HideSelection = false,
            Font = new Font("Microsoft YaHei UI", 9F)
        };
        _tree.AfterSelect += (_, e) =>
        {
            if (e.Node?.Tag is not EndpointDefinition ep || _syncingSelection) return;
            _syncingSelection = true;
            try
            {
                if (_endpointCombo.SelectedItem != ep) _endpointCombo.SelectedItem = ep;
                ShowEndpoint(ep);
            }
            finally { _syncingSelection = false; }
        };

        panel.Controls.Add(_tree);
        panel.Controls.Add(_endpointCombo);
        panel.Controls.Add(label);
        return panel;
    }

    private Control BuildRequestResponse()
    {
        _requestSplit = new SplitContainer { Dock = DockStyle.Fill, Orientation = Orientation.Horizontal };
        var split = _requestSplit;
        var request = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 6, Padding = new Padding(10, 6, 10, 4) };
        request.RowStyles.Add(new RowStyle(SizeType.Absolute, 28));
        request.RowStyles.Add(new RowStyle(SizeType.Absolute, 44));
        request.RowStyles.Add(new RowStyle(SizeType.Absolute, 32));
        request.RowStyles.Add(new RowStyle(SizeType.Absolute, 130));
        request.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        request.RowStyles.Add(new RowStyle(SizeType.Absolute, 38));

        _titleLabel = new Label { Dock = DockStyle.Fill, Font = new Font("Microsoft YaHei UI", 11F, FontStyle.Bold), Text = "请从左侧选择接口" };
        request.Controls.Add(_titleLabel, 0, 0);
        _summaryLabel = new Label { Dock = DockStyle.Fill, ForeColor = SystemColors.GrayText, Text = "" };
        request.Controls.Add(_summaryLabel, 0, 1);

        var urlRow = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1 };
        urlRow.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 46));
        urlRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        urlRow.Controls.Add(new Label { Text = "URL", Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleLeft }, 0, 0);
        _urlBox = new TextBox { Dock = DockStyle.Fill, ReadOnly = true, Font = new Font("Consolas", 9F), BackColor = SystemColors.Control };
        urlRow.Controls.Add(_urlBox, 1, 0);
        request.Controls.Add(urlRow, 0, 2);

        var paramGroup = new GroupBox { Text = "参数（示例值来自接口文档 V1.2，可直接修改；自动 UTF-8 URL 编码）", Dock = DockStyle.Fill };
        _paramPanel = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 3, AutoScroll = true, Padding = new Padding(4) };
        _paramPanel.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 150));
        _paramPanel.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 260));
        _paramPanel.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        paramGroup.Controls.Add(_paramPanel);
        request.Controls.Add(paramGroup, 0, 3);

        var bodyGroup = new GroupBox { Text = "请求 Body（JSON，可编辑；GET / 无体接口自动禁用）", Dock = DockStyle.Fill };
        _bodyBox = new TextBox
        {
            Dock = DockStyle.Fill,
            Multiline = true,
            ScrollBars = ScrollBars.Both,
            AcceptsReturn = true,
            Font = new Font("Consolas", 9F),
            WordWrap = false
        };
        bodyGroup.Controls.Add(_bodyBox);
        request.Controls.Add(bodyGroup, 0, 4);

        var buttons = new FlowLayoutPanel { Dock = DockStyle.Fill, FlowDirection = FlowDirection.LeftToRight };
        _sendButton = new Button { Text = "发送请求 (Ctrl+Enter)", Width = 160, Height = 30 };
        _sendButton.Click += async (_, _) => await SendAsync();
        var reset = new Button { Text = "恢复示例", Width = 90, Height = 30 };
        reset.Click += (_, _) => RestoreExample();
        var copyCurl = new Button { Text = "复制 cURL（脱敏）", Width = 150, Height = 30 };
        copyCurl.Click += (_, e) => CopyCurl(false);
        var copyCurlFull = new Button { Text = "复制 cURL（含凭据）", Width = 165, Height = 30 };
        copyCurlFull.Click += (_, e) => CopyCurl(true);
        buttons.Controls.Add(_sendButton);
        buttons.Controls.Add(reset);
        buttons.Controls.Add(copyCurl);
        buttons.Controls.Add(copyCurlFull);
        request.Controls.Add(buttons, 0, 5);
        split.Panel1.Controls.Add(request);

        var tabs = new TabControl { Dock = DockStyle.Fill };
        _responseBox = NewReadOnlyBox();
        var responseTab = new TabPage("响应");
        responseTab.Controls.Add(_responseBox);
        tabs.TabPages.Add(responseTab);
        _curlBox = NewReadOnlyBox();
        var curlTab = new TabPage("cURL");
        curlTab.Controls.Add(_curlBox);
        tabs.TabPages.Add(curlTab);
        split.Panel2.Controls.Add(tabs);
        return split;
    }

    private static TextBox NewReadOnlyBox() => new()
    {
        Dock = DockStyle.Fill,
        Multiline = true,
        ReadOnly = true,
        ScrollBars = ScrollBars.Both,
        WordWrap = false,
        Font = new Font("Consolas", 9F),
        BackColor = SystemColors.Window
    };

    private Control BuildLogPanel()
    {
        var group = new GroupBox { Text = "完整调用日志（自动写入 %LOCALAPPDATA%\\EFBM\\DeviceApiTester\\logs，AppSecret 脱敏）", Dock = DockStyle.Fill };
        _logBox = NewReadOnlyBox();
        group.Controls.Add(_logBox);
        return group;
    }

    private void LoadEndpoints()
    {
        _endpoints = EndpointCatalog.Load();
        _tree.Nodes.Clear();
        _endpointCombo.DisplayMember = nameof(EndpointDefinition.NodeText);
        _endpointCombo.Items.Clear();
        foreach (var group in _endpoints.GroupBy(e => e.Group))
        {
            var parent = _tree.Nodes.Add(group.Key);
            foreach (var endpoint in group)
            {
                var node = parent.Nodes.Add(endpoint.NodeText);
                node.Tag = endpoint;
                _endpointCombo.Items.Add(endpoint);
            }
        }
        _tree.ExpandAll();
        if (_endpoints.Count > 0)
        {
            _endpointCombo.SelectedItem = _endpoints[0];
            SelectTreeNode(_endpoints[0]);
            ShowEndpoint(_endpoints[0]);
        }
        _statusLabel.Text = $"已加载 {_endpoints.Count} 个入站接口 · 配置：{ConfigStore.ConfigPath}";
    }

    private void ShowEndpoint(EndpointDefinition endpoint)
    {
        _current = endpoint;
        _titleLabel.Text = $"{endpoint.Id}  {endpoint.Method} {endpoint.Path}  {endpoint.Title}";
        _summaryLabel.Text = endpoint.Summary;

        _paramBoxes.Clear();
        _paramPanel.Controls.Clear();
        _paramPanel.RowCount = 0;
        if (endpoint.Params.Count == 0)
        {
            _paramPanel.RowCount = 1;
            _paramPanel.RowStyles.Add(new RowStyle(SizeType.Absolute, 26));
            _paramPanel.Controls.Add(new Label { Text = "（无参数）", ForeColor = SystemColors.GrayText }, 0, 0);
        }
        else
        {
            foreach (var param in endpoint.Params)
            {
                var row = _paramPanel.RowCount++;
                _paramPanel.RowStyles.Add(new RowStyle(SizeType.Absolute, 28));
                _paramPanel.Controls.Add(new Label
                {
                    Text = $"{param.Location} · {param.Name}" + (param.Required.StartsWith("是") ? " *" : ""),
                    Dock = DockStyle.Fill,
                    TextAlign = ContentAlignment.MiddleLeft
                }, 0, row);
                var box = new TextBox { Text = param.Example ?? "", Dock = DockStyle.Fill, Margin = new Padding(3, 2, 8, 2) };
                _paramBoxes[ParamKey(param)] = box;
                _paramPanel.Controls.Add(box, 1, row);
                _paramPanel.Controls.Add(new Label
                {
                    Text = $"{param.Type}｜{param.Description}",
                    Dock = DockStyle.Fill,
                    ForeColor = SystemColors.GrayText,
                    AutoEllipsis = true
                }, 2, row);
            }
        }

        var hasBody = !String.IsNullOrEmpty(endpoint.BodyExample);
        _bodyBox.Enabled = hasBody;
        _bodyBox.Text = hasBody ? endpoint.BodyExample : "";
        _urlBox.Text = PrepareCurrent().Url;
        _curlBox.Text = CurlBuilder.Build(PrepareCurrent(), _config, false);
    }

    private void SelectTreeNode(EndpointDefinition endpoint)
    {
        foreach (TreeNode parent in _tree.Nodes)
        {
            foreach (TreeNode node in parent.Nodes)
            {
                if (ReferenceEquals(node.Tag, endpoint))
                {
                    _tree.SelectedNode = node;
                    return;
                }
            }
        }
    }

    private static String ParamKey(EndpointParam param) => $"{param.Location}|{param.Name}";

    private PreparedRequest PrepareCurrent()
    {
        var values = new Dictionary<String, String>(StringComparer.OrdinalIgnoreCase);
        foreach (var pair in _paramBoxes) values[pair.Key] = pair.Value.Text.Trim();
        if (_current is null) return RequestBuilder.Prepare(
            new EndpointDefinition(), _config.BaseUrl, values, _bodyBox.Text, _config);
        return RequestBuilder.Prepare(_current, _config.BaseUrl, values, _bodyBox.Text, _config);
    }

    private async Task SendAsync()
    {
        if (_current is null) return;
        var request = PrepareCurrent();
        _urlBox.Text = request.Url;
        var curl = CurlBuilder.Build(request, _config, false);
        _curlBox.Text = curl;
        _sendButton.Enabled = false;
        Cursor = Cursors.WaitCursor;
        try
        {
            var result = await RequestExecutor.ExecuteAsync(request, _config, CancellationToken.None);
            _responseBox.Text = FormatResponse(result);
            var log = LogService.Write(_current, request, result, curl);
            _logBox.AppendText(log);
            _logBox.SelectionStart = _logBox.TextLength;
            _logBox.ScrollToCaret();
            _statusLabel.Text = result.IsSuccess
                ? $"成功：HTTP {result.StatusCode} · {result.ElapsedMs} ms · {_current.Id} {_current.Title}"
                : $"失败：{(result.Error.Length > 0 ? result.Error : $"HTTP {result.StatusCode} {result.StatusText}")} · {_current.Id}";
        }
        finally
        {
            _sendButton.Enabled = true;
            Cursor = Cursors.Default;
        }
    }

    private static String FormatResponse(RequestResult result)
    {
        var head = $"HTTP {result.StatusCode} {result.StatusText}    {result.ElapsedMs} ms";
        if (result.Error.Length > 0) head += $"    ERROR: {result.Error}";
        var body = result.Body;
        try
        {
            using var doc = JsonDocument.Parse(body);
            body = JsonSerializer.Serialize(doc.RootElement, new JsonSerializerOptions { WriteIndented = true });
        }
        catch
        {
            // 非 JSON 响应原样展示。
        }
        return head + Environment.NewLine + Environment.NewLine + (body.Length == 0 ? "（空响应）" : body);
    }

    private void RestoreExample()
    {
        if (_current is null) return;
        foreach (var param in _current.Params)
            if (_paramBoxes.TryGetValue(ParamKey(param), out var box)) box.Text = param.Example ?? "";
        _bodyBox.Text = _current.BodyExample ?? "";
        _urlBox.Text = PrepareCurrent().Url;
        _curlBox.Text = CurlBuilder.Build(PrepareCurrent(), _config, false);
    }

    private void CopyCurl(Boolean includeCredential)
    {
        try
        {
            Clipboard.SetText(CurlBuilder.Build(PrepareCurrent(), _config, includeCredential));
            _statusLabel.Text = includeCredential ? "已复制 cURL（含真实凭据，请谨慎粘贴）" : "已复制 cURL（凭据已脱敏）";
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, $"复制失败：{ex.Message}", "提示", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    private void SaveConfigFromUi()
    {
        _config.BaseUrl = _baseUrlBox.Text.Trim();
        _config.AppKey = _appKeyBox.Text.Trim();
        _config.AppSecret = _appSecretBox.Text;
        _config.AppKeyHeader = _keyHeaderBox.Text.Trim();
        _config.AppSecretHeader = _secretHeaderBox.Text.Trim();
        _config.TimeoutSeconds = Int32.TryParse(_timeoutBox.Text.Trim(), out var timeout) && timeout > 0 ? timeout : 10;
        _config.IncludeCredentialInCurl = _includeCredentialBox.Checked;
        _config.LogDirectory = ConfigStore.DefaultLogDirectory;
        ConfigStore.Save(_config);
        if (_current is not null) _curlBox.Text = CurlBuilder.Build(PrepareCurrent(), _config, false);
        _statusLabel.Text = "配置已保存（AppSecret 已用 Windows DPAPI 加密）";
    }

    private void OpenLogFolder()
    {
        try
        {
            Directory.CreateDirectory(ConfigStore.DefaultLogDirectory);
            Process.Start(new ProcessStartInfo("explorer.exe", ConfigStore.DefaultLogDirectory) { UseShellExecute = true });
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, $"打开日志目录失败：{ex.Message}", "提示", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        SaveConfigFromUi();
        base.OnFormClosing(e);
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        if (keyData == (Keys.Control | Keys.Enter))
        {
            _ = SendAsync();
            return true;
        }
        return base.ProcessCmdKey(ref msg, keyData);
    }
}
