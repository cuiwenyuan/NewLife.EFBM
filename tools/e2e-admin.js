// EFBM 后台端到端冒烟（Cube WebAPI 版）：真实登录 -> 逐页核对 SPA 依赖的接口 -> 按钮级权限。
//
// 为什么要重写：MVC 版后台是服务端渲染，页面回归看「GET 页面 -> 200 + 标题 + 无异常标记」就够了。
// WebAPI 版后台是魔方自带的 Vue SPA，页面壳永远是 200，真正的故障落在接口上：
//   菜单没生成 -> meta 里 menuId = 0 ；实体改了字段没同步 -> list 少列；
//   按钮权限标错 -> 只读账号也能看见写按钮；控制器改坏 -> 列表接口 code 500。
// 所以这里断言的是「14 个页面各自依赖的接口」，而不是 HTML 文本。
//
// 登录也简化了：MVC 版要走 RSA 挑战（/Admin/User/GetLoginKey + jsencrypt 加密口令），
// WebAPI 版 /Auth/Login 直接收明文 JSON，回 HS256 JWT；Bearer 与 Cookie 都能认证，这里统一用 Bearer。
//
// 用法：node tools/e2e-admin.js [BASE_URL] [用户名] [密码] [只读用户名] [只读密码]
//   只读账号留空则跳过按钮级权限断言（tools/e2e-admin.sh 会自动建一个）。
// 退出码：0 = 全部通过；1 = 有断言失败；2 = 前置失败（登录不上等）

const BASE = process.argv[2] || 'http://127.0.0.1:5199';
const USER = process.argv[3] || 'admin';
const PASS = process.argv[4] || 'admin';
const READER = process.argv[5] || '';
const READER_PASS = process.argv[6] || PASS;

// 10 个实体页：控制器名 / meta 里的 entity.displayName / 是否只读控制器
// 只读标志一并断言：把 ReadOnlyEntityController 误换成 EntityController 会让只读页冒出写接口。
const ENTITIES = [
  ['Device', '设备', false],
  ['DeviceEventRaw', '原始上报报文', true],
  ['WorkOrder', '工单', true],
  ['ProductionRecord', '逐件完成明细', true],
  ['FaultRecord', '故障记录', true],
  ['DeadLetter', '死信消息', true],
  ['StatusDict', '状态字典', false],
  ['AppCredential', '设备凭据', false],
  ['DeviceStatusLog', '设备状态流水', true],
  ['ConsumerGroup', '消费组登记', false],
];

// 4 个自建静态页：地址 / 标题 / 页面里必须出现的功能标记 / 数据端点
// 静态页是原生 JS + localStorage 里的令牌，页面壳能打开不代表功能在，所以要连数据端点一起打。
const STATIC_PAGES = [
  ['/admin/maintenance.html', '数据维护', ['data-need'], '/api/Efbm/EventMaintenance/Capability'],
  ['/admin/fault-disposal.html', '故障处置', ['QueryOpen'], '/api/Efbm/FaultDisposal/QueryOpen?page=1&pageSize=1'],
  ['/admin/queue-monitor.html', '消费组监控', ['Snapshot'], '/api/Efbm/QueueMonitor/Snapshot'],
  ['/admin/field-evolution.html', '字段演进', ['Scan'], '/api/Efbm/FieldEvolution/Scan?days=7&maxRows=50'],
];

// 管理员视角的 Capability 期望值：QueueMonitor 是纯只读页（菜单里没有写权限位），canWrite 天然为 false；
// FaultDisposal 没有删除动作，canDelete 天然为 false。两者都属于设计而非缺陷。
const CAPABILITY_ADMIN = {
  EventMaintenance: [true, true],
  FaultDisposal: [true, false],
  QueueMonitor: [false, false],
  FieldEvolution: [true, true],
};

let failures = 0;
let passes = 0;
const pass = (msg) => {
  passes++;
  console.log(`  [PASS] ${msg}`);
};
const fail = (msg) => {
  failures++;
  console.log(`  [FAIL] ${msg}`);
};
const skip = (msg) => console.log(`  [SKIP] ${msg}`);

/** 发一次请求；返回 { status, json, text }。json 解析失败时置 null。 */
async function call(path, { method = 'GET', token, headers = {}, body } = {}) {
  const h = { Accept: 'application/json', ...headers };
  if (token) h.Authorization = 'Bearer ' + token;
  const res = await fetch(new URL(path, BASE), { method, headers: h, body });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // 静态页是 HTML，解析失败属正常，由调用方看 text
  }
  return { status: res.status, json, text };
}

/** 统一响应体断言：HTTP 200 且 code = 0。 */
function isOk(r) {
  return r.status === 200 && r.json && r.json.code === 0;
}

/** 登录并取令牌；失败返回 { error }。 */
async function login(username, password) {
  const r = await call('/Auth/Login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, remember: true }),
  });
  if (r.status !== 200 || !r.json) return { error: `登录接口返回 ${r.status}：${r.text.slice(0, 160)}` };
  if (r.json.code !== 0) return { error: `登录失败：${r.json.message}` };
  const token = (r.json.data || {}).access_token;
  if (!token) return { error: '登录成功但响应里没有 access_token' };
  return { token, json: r.json };
}

(async () => {
  console.log(`==> 后台端到端冒烟（WebAPI）：${BASE}`);

  // ---------------------------------------------------------------- ① 未登录
  const health = await call('/health');
  if (health.status === 200 && health.json && health.json.status === 'ok') pass('/health = 200 且 status=ok（匿名）');
  else fail(`/health 返回 ${health.status} / ${health.text.slice(0, 80)}`);

  for (const path of ['/api/Efbm/Device', '/api/Efbm/Device/meta']) {
    const r = await call(path);
    if (r.status === 401) pass(`未登录访问 ${path} 被拒绝（401）`);
    else fail(`未登录访问 ${path} 返回 ${r.status}（期望 401，否则后台裸奔）`);
  }

  const forged = await call('/api/Efbm/Device/meta', { token: 'forged.token.value' });
  if (forged.status === 401) pass('伪造令牌被拒绝（401）');
  else fail(`伪造令牌返回 ${forged.status}（期望 401）`);

  // 静态页是「壳公开、数据要令牌」的设计：壳匿名可开，接口没令牌拿不到数据。
  const anonStatic = await call('/admin/maintenance.html');
  if (anonStatic.status === 200 && anonStatic.text.includes('Capability'))
    pass('静态页壳匿名可访问（页面自带登录态检查）');
  else fail(`/admin/maintenance.html 返回 ${anonStatic.status}，页面内没有 Capability 检查`);

  // ---------------------------------------------------------------- ② 登录
  const auth = await login(USER, PASS);
  if (auth.error) {
    console.log(`  [FAIL] 管理员登录失败：${auth.error}`);
    process.exit(2);
  }
  const segs = auth.token.split('.');
  if (segs.length === 3) pass(`管理员登录成功（JWT 三段，长度 ${auth.token.length}）`);
  else fail(`登录拿到的不是 JWT：${auth.token.slice(0, 40)}`);
  const token = auth.token;

  const wrong = await login(USER, PASS + '__wrong__');
  if (wrong.error) pass(`错误口令被拒绝（${wrong.error}）`);
  else fail('错误口令竟然登录成功');

  const info = await call('/Auth/Info', { token });
  const me = (info.json || {}).data || {};
  if (isOk(info) && me.name === USER) pass(`/Auth/Info 身份正确（${me.name} / ${me.roleName}）`);
  else fail(`/Auth/Info 返回 ${info.status} / ${JSON.stringify(info.json).slice(0, 120)}`);

  // ---------------------------------------------------------------- ③ 10 个实体页
  for (const [name, displayName, readOnly] of ENTITIES) {
    const meta = await call(`/api/Efbm/${name}/meta`, { token });
    if (!isOk(meta)) {
      fail(`${name}/meta 返回 ${meta.status} / ${(meta.json || {}).message || meta.text.slice(0, 80)}`);
      continue;
    }
    const d = meta.json.data || {};
    const entity = d.entity || {};
    const setting = d.setting || {};
    const cols = d.list || [];

    const problems = [];
    if (entity.name !== name) problems.push(`entity.name=${entity.name}`);
    if (entity.displayName !== displayName) problems.push(`displayName=${entity.displayName}（期望 ${displayName}）`);
    if (cols.length === 0) problems.push('list 没有列');
    if (!setting.menuId) problems.push('menuId 为空（菜单没生成，SPA 会白屏）');
    if (setting.isReadOnly !== readOnly) problems.push(`isReadOnly=${setting.isReadOnly}（期望 ${readOnly}）`);
    if (problems.length) {
      fail(`${name}/meta 异常：${problems.join('；')}`);
      continue;
    }

    // 列表接口：SPA 首页就靠它，code 非 0 时页面上是一片空白而不是报错。
    const list = await call(`/api/Efbm/${name}?page=1&pageSize=5`, { token });
    const page = (list.json || {}).page || {};
    if (!isOk(list)) fail(`${name} 列表接口返回 ${list.status} / ${(list.json || {}).message || list.text.slice(0, 80)}`);
    else if (!Array.isArray(list.json.data)) fail(`${name} 列表接口 data 不是数组`);
    else if (typeof page.totalCount !== 'number') fail(`${name} 列表接口缺 page.totalCount`);
    else pass(`${name} meta ${cols.length} 列 / menuId ${setting.menuId} / 列表 ${page.totalCount} 条`);
  }

  // ---------------------------------------------------------------- ④ 4 个自建静态页
  for (const [url, title, markers, dataPath] of STATIC_PAGES) {
    const pageRes = await call(url);
    if (pageRes.status !== 200) {
      fail(`${url} 返回 ${pageRes.status}（期望 200）`);
      continue;
    }
    if (!pageRes.text.includes(`<title>${title}`)) {
      fail(`${url} 标题里找不到「${title}」`);
      continue;
    }
    const missing = markers.filter((m) => !pageRes.text.includes(m));
    if (missing.length) {
      fail(`${url} 页面里缺功能标记「${missing.join('/')}」`);
      continue;
    }
    const data = await call(dataPath, { token });
    if (!isOk(data)) {
      fail(`${url} 的数据端点 ${dataPath} 返回 ${data.status} / ${(data.json || {}).message || data.text.slice(0, 80)}`);
      continue;
    }
    // 端点自身的关键字段：拿得到 data 不代表结构没变，三个页面的首屏字段各抽查一个。
    const dd = data.json.data || {};
    const shape = [];
    if (dataPath.includes('QueryOpen')) {
      if (!Array.isArray(dd.items)) shape.push('items 不是数组');
      if (typeof dd.total !== 'number') shape.push('total 不是数字');
    } else if (dataPath.includes('Snapshot')) {
      if (typeof dd.sampledAt !== 'string') shape.push('缺 sampledAt');
      if (typeof dd.streamKey !== 'string') shape.push('缺 streamKey');
    } else if (dataPath.includes('Scan')) {
      if (typeof dd.scannedRows !== 'number') shape.push('缺 scannedRows');
      if (!Array.isArray(dd.known)) shape.push('known 不是数组');
    }
    if (shape.length) {
      fail(`${url} 数据端点结构变了：${shape.join('；')}`);
      continue;
    }
    pass(`${url} 200，功能标记齐全，数据端点 code=0`);
  }

  // Capability：SPA 页面靠它决定要不要渲染写控件
  for (const [page, [canWrite, canDelete]] of Object.entries(CAPABILITY_ADMIN)) {
    const r = await call(`/api/Efbm/${page}/Capability`, { token });
    const d = (r.json || {}).data || {};
    if (!isOk(r)) fail(`${page}/Capability 返回 ${r.status}`);
    else if (d.canWrite !== canWrite || d.canDelete !== canDelete)
      fail(`${page}/Capability = 写${d.canWrite}/删${d.canDelete}（管理员期望 写${canWrite}/删${canDelete}）`);
    else pass(`${page}/Capability = 写${canWrite}/删${canDelete}（操作人 ${d.operatorName}）`);
  }

  // ---------------------------------------------------------------- ⑤ 按钮级权限（管理员）
  // 工具栏按钮不只影响显隐：kind/url/requiresSelection 一旦丢失，SPA 会渲染出点了没反应的按钮。
  // 目标地址必须是 SPA 路由：四个运维页已迁进前端，指向 /admin/*.html 会把用户甩出 SPA 外壳。
  const TB_EXPECT = [
    [
      'DeviceEventRaw',
      [
        ['Maintenance', 'link', '/Efbm/EventMaintenance'],
        ['FieldEvolution', 'link', '/Efbm/FieldEvolution'],
        ['ReplaySelected', 'request', 'ReplaySelected'],
      ],
    ],
    ['FaultRecord', [['Disposal', 'link', '/Efbm/FaultDisposal']]],
    ['DeadLetter', [['ReplaySelected', 'request', 'ReplaySelected']]],
    ['ConsumerGroup', [['Monitor', 'link', '/Efbm/QueueMonitor']]],
  ];
  for (const [name, expect] of TB_EXPECT) {
    const r = await call(`/api/Efbm/${name}/meta`, { token });
    const actual = ((r.json || {}).data || {}).toolbar || [];
    const problems = [];
    for (const [btnName, kind, target] of expect) {
      const btn = actual.find((b) => b.name === btnName);
      if (!btn) {
        problems.push(`缺按钮 ${btnName}`);
        continue;
      }
      if (btn.kind !== kind) problems.push(`${btnName}.kind=${btn.kind}（期望 ${kind}）`);
      if (kind === 'link' && btn.url !== target) problems.push(`${btnName}.url=${btn.url}（期望 ${target}）`);
      if (kind === 'request') {
        if (btn.action !== target) problems.push(`${btnName}.action=${btn.action}`);
        if (!btn.requiresSelection) problems.push(`${btnName} 丢了 requiresSelection`);
      }
    }
    if (problems.length) fail(`${name} 工具栏异常：${problems.join('；')}`);
    else pass(`${name} 工具栏 ${actual.length} 个按钮，类型与地址正确`);
  }

  // ---------------------------------------------------------------- ⑥ 按钮级权限（只读）
  if (!READER) {
    skip('未提供只读账号，跳过只读角色的按钮级断言');
  } else {
    const reader = await login(READER, READER_PASS);
    if (reader.error) {
      fail(`只读账号登录失败：${reader.error}`);
    } else {
      pass(`只读账号 ${READER} 登录成功`);

      // 写按钮（Update/Delete 级）必须整颗消失，而不只是置灰
      for (const [name, hidden] of [
        ['DeviceEventRaw', 'ReplaySelected'],
        ['DeadLetter', 'ReplaySelected'],
      ]) {
        const r = await call(`/api/Efbm/${name}/meta`, { token: reader.token });
        const actual = ((r.json || {}).data || {}).toolbar || [];
        if (actual.some((b) => b.name === hidden)) fail(`只读账号在 ${name} 仍能看到写按钮 ${hidden}`);
        else pass(`只读账号看不到 ${name} 的写按钮 ${hidden}（剩 ${actual.length} 个 Detail 级按钮）`);
      }

      // Detail 级按钮应当仍然可见，否则只读账号连页面入口都没了
      const fr = await call('/api/Efbm/FaultRecord/meta', { token: reader.token });
      const frTb = ((fr.json || {}).data || {}).toolbar || [];
      if (frTb.some((b) => b.name === 'Disposal')) pass('只读账号仍能看到 FaultRecord 的「故障处置」入口（Detail 级）');
      else fail('只读账号看不到 FaultRecord 的「故障处置」入口（Detail 级应当可见）');

      // 看得见的入口之外，绕开按钮直接调接口必须被挡
      const replay = await call('/api/Efbm/DeviceEventRaw/ReplaySelected', {
        method: 'POST',
        token: reader.token,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ keys: '1' }).toString(),
      });
      if (replay.status === 403) pass('只读账号直接调 ReplaySelected 被拒绝（403）');
      else fail(`只读账号调 ReplaySelected 返回 ${replay.status}（期望 403）`);

      // 静态页的写控件靠 Capability 隐藏，四个页面必须一致地给出 false
      const wrongCaps = [];
      for (const page of Object.keys(CAPABILITY_ADMIN)) {
        const r = await call(`/api/Efbm/${page}/Capability`, { token: reader.token });
        const d = (r.json || {}).data || {};
        if (d.canWrite !== false || d.canDelete !== false) wrongCaps.push(`${page}=写${d.canWrite}/删${d.canDelete}`);
        if (d.operatorName !== READER) wrongCaps.push(`${page} 操作人=${d.operatorName}`);
      }
      if (wrongCaps.length) fail(`只读账号的 Capability 不对：${wrongCaps.join('；')}`);
      else pass('只读账号在 4 个静态页上 canWrite/canDelete 全为 false（写控件会被整块隐藏）');
    }
  }

  // ---------------------------------------------------------------- ⑦ SPA 层断言
  // 四个运维页已从静态页迁进 SPA（apps/efbm 下的 DefaultListPage / index.vue 共用同一组件）。
  // 这里断言「菜单口径 / 深链回退 / 前端产物可取」三件事：
  //   - 菜单必须指回 /Efbm/{Controller}，且 newWindow=false（true 会让浏览器另开窗口跳出 SPA 外壳）；
  //   - 深链（直接敲地址、刷新）必须由 SPA 回退接住，返回 200 + 挂载容器，而不是 404；
  //   - index.html 引用的 /assets/* 必须可取，否则页面白屏但 HTML 仍是 200（最容易漏判的一类故障）；
  //   - 旧静态页保留为回退，仍须 200——迁到 SPA 不等于把退路删掉。
  {
    const SPA_PAGES = [
      ['EventMaintenance', '/Efbm/EventMaintenance', '/admin/maintenance.html'],
      ['FaultDisposal', '/Efbm/FaultDisposal', '/admin/fault-disposal.html'],
      ['QueueMonitor', '/Efbm/QueueMonitor', '/admin/queue-monitor.html'],
      ['FieldEvolution', '/Efbm/FieldEvolution', '/admin/field-evolution.html'],
    ];

    const mt = await call('/api/Admin/Index/GetMenuTree', { token });
    const flatMenus = [];
    (function walk(nodes) {
      for (const n of nodes || []) {
        flatMenus.push(n);
        walk(n.children);
      }
    })((mt.json || {}).data);

    const menuProblems = [];
    for (const [controller, spaUrl] of SPA_PAGES) {
      const menu = flatMenus.find((m) => (m.url || '').toLowerCase() === spaUrl.toLowerCase());
      if (!menu) {
        menuProblems.push(`${controller} 菜单未指向 ${spaUrl}`);
        continue;
      }
      if (menu.newWindow) menuProblems.push(`${controller} newWindow=true（应为 false，否则跳出 SPA）`);
    }
    if (menuProblems.length) fail(`运维页菜单口径不对：${menuProblems.join('；')}`);
    else pass('四个运维页菜单均已指向 SPA 路由且 newWindow=false');

    // 深链回退 + 旧静态页回退
    const shell = await call('/');
    const asset = /src="(\/assets\/[^"]+\.js)"/.exec(shell.text || '');
    if (shell.status === 200 && (shell.text || '').includes('<div id="app">'))
      pass('SPA 外壳 / 返回 200 且含挂载容器 #app');
    else fail(`SPA 外壳 / 返回 ${shell.status}，或缺少 #app 容器`);

    if (asset) {
      const js = await call(asset[1]);
      if (js.status === 200) pass(`SPA 主包 ${asset[1]} 可取（${js.text.length} 字节）`);
      else fail(`SPA 主包 ${asset[1]} 返回 ${js.status}（HTML 200 但资源 404 会白屏）`);
    } else fail('SPA 外壳里找不到 /assets/*.js 引用');

    for (const [controller, spaUrl, legacy] of SPA_PAGES) {
      const deep = await call(spaUrl);
      if (deep.status === 200 && (deep.text || '').includes('<div id="app">'))
        pass(`${spaUrl} 深链由 SPA 回退接住（${controller}）`);
      else fail(`${spaUrl} 深链返回 ${deep.status}，未落到 SPA 外壳`);

      const old = await call(legacy);
      if (old.status === 200) pass(`${legacy} 旧静态页仍可访问（回退保留）`);
      else fail(`${legacy} 旧静态页返回 ${old.status}（回退被误删）`);
    }
  }

  console.log('');
  if (failures === 0) {
    console.log(`==> 后台端到端冒烟：全部通过（${passes} 项）`);
    process.exit(0);
  }
  console.log(`==> 后台端到端冒烟：${failures} 项失败（通过 ${passes} 项）`);
  process.exit(1);
})().catch((e) => {
  console.error(`  冒烟执行异常：${e.stack || e}`);
  process.exit(2);
});
