// P1 探测脚本：验证 WebAPI 版（Cube + Vue SPA）的实体页按钮能力是否与 MVC 版等价
// 用法：node tools/p1-probe.js            （默认连 http://127.0.0.1:5302）
//       EFBM_BASE=http://host:port node tools/p1-probe.js
// 凭据取环境变量 ADMIN_USER / ADMIN_PASSWORD，默认沿用项目开发账号（与 e2e-admin.sh 一致）。

const BASE = (process.env.EFBM_BASE || 'http://127.0.0.1:5302').replace(/\/+$/, '');
const USER = process.env.ADMIN_USER || 'admin';
const PASS = process.env.ADMIN_PASSWORD || 'admin';

// 按基类区分：可写 = EntityController，只读 = ReadOnlyEntityController
const ENTITIES = [
  { name: 'Device', writable: true },
  { name: 'StatusDict', writable: true },
  { name: 'AppCredential', writable: true },
  { name: 'ConsumerGroup', writable: true },
  { name: 'DeviceEventRaw', writable: false },
  { name: 'DeadLetter', writable: false },
  { name: 'ProductionRecord', writable: false },
  { name: 'WorkOrder', writable: false },
  { name: 'FaultRecord', writable: false },
  { name: 'DeviceStatusLog', writable: false },
];

let cookies = '';
let token = '';

function authHeaders(extra = {}) {
  const h = { ...extra };
  if (cookies) h['Cookie'] = cookies;
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

async function call(path, options = {}) {
  const url = BASE + path;
  const res = await fetch(url, { ...options, headers: authHeaders(options.headers || {}) });
  const setCookie = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  if (setCookie.length) {
    const jar = new Map(cookies ? cookies.split('; ').map(c => [c.split('=')[0], c]) : []);
    for (const c of setCookie) { const kv = c.split(';')[0]; jar.set(kv.split('=')[0], kv); }
    cookies = [...jar.values()].join('; ');
  }
  const text = await res.text();
  let body = text;
  try { body = JSON.parse(text); } catch { /* 非 JSON 原样保留 */ }
  return { status: res.status, body, headers: res.headers };
}

async function login() {
  const r = await call('/Auth/Login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USER, password: PASS, remember: true }),
  });
  const d = r.body && typeof r.body === 'object' ? r.body : {};
  const data = d.data || {};
  token = data.accessToken || data.access_token || data.Token || data.token || '';
  return {
    status: r.status,
    code: d.code,
    message: d.message,
    hasToken: !!token,
    tokenField: Object.keys(data).filter(k => /token/i.test(k)),
    dataKeys: Object.keys(data),
    cookie: cookies ? cookies.split(';').map(s => s.split('=')[0]).join(',') : '',
    raw: typeof r.body === 'string' ? r.body.slice(0, 200) : undefined,
  };
}

function shapeMeta(d) {
  if (!d || typeof d !== 'object') return null;
  const arr = v => (Array.isArray(v) ? v : []);
  // meta 的空数组是 truthy，不能用 || 兜底；取第一个非空数组
  const pick = (...cands) => cands.find(c => Array.isArray(c) && c.length) || [];
  const fname = f => (f && (f.name || f.Name)) || '?';
  const e = d.entity || d.Entity || {};
  const form = arr(d.form || d.Form);
  return {
    displayName: e.displayName || e.DisplayName || '',
    list: arr(d.list || d.List).map(fname),
    form: form.map(fname),
    add: pick(d.addForm, d.add, d.Add, form).map(fname),
    edit: pick(d.editForm, d.edit, d.Edit, form).map(fname),
    search: arr(d.search || d.Search).map(fname),
    detail: arr(d.detail || d.Detail).map(fname),
    setting: d.setting || d.Setting || {},
    ui: d.ui || d.Ui || {},
    topKeys: Object.keys(d),
  };
}

function pickFlags(setting, ui) {
  const s = setting || {};
  const u = ui || {};
  const pick = (k) => {
    for (const src of [s, u]) {
      if (src && src[k] !== undefined) return src[k];
      const lower = k.charAt(0).toLowerCase() + k.slice(1);
      if (src && src[lower] !== undefined) return src[lower];
    }
    return undefined;
  };
  const keys = ['add', 'batchDelete', 'importFile', 'exportFile', 'advanced', 'enableToolbar', 'enableExport', 'enableImport'];
  const out = {};
  for (const k of keys) out[k] = pick(k);
  return out;
}

async function main() {
  const report = { base: BASE, login: null, entities: [], errors: [] };

  report.login = await login();
  if (!report.login.hasToken && !report.login.cookie) {
    report.errors.push('登录未取得 token 也未取得 cookie');
  }

  for (const ent of ENTITIES) {
    const prefix = `/api/Efbm/${ent.name}`;
    const item = { name: ent.name, writable: ent.writable, prefix };

    // 1) meta
    const meta = await call(`${prefix}/meta`);
    item.metaStatus = meta.status;
    const md = meta.body && typeof meta.body === 'object' ? meta.body : {};
    item.metaCode = md.code;
    item.metaMessage = md.message;
    const data = md.data || md;
    item.meta = shapeMeta(data);
    item.flags = item.meta ? pickFlags(item.meta.setting, item.meta.ui) : null;

    // 2) 列表首页
    const list = await call(`${prefix}?page=1&pageSize=10`);
    item.listStatus = list.status;
    const lb = list.body && typeof list.body === 'object' ? list.body : {};
    item.listCode = lb.code;
    item.listMessage = lb.message;
    const ld = lb.data !== undefined ? lb.data : lb;
    item.listShape = {
      topKeys: lb.data !== undefined ? ['data', ...Object.keys(lb)] : Object.keys(lb),
      dataKeys: ld && typeof ld === 'object' ? Object.keys(ld) : typeof ld,
      count: Array.isArray(ld) ? ld.length : (ld && Array.isArray(ld.list) ? ld.list.length : (ld && typeof ld.total === 'number' ? ld.total : undefined)),
    };

    // 3) 导出探测（只读一个字节判断是否可下载）
    const exp = await call(`${prefix}/export?page=1&pageSize=1`);
    item.exportStatus = exp.status;
    item.exportType = exp.headers.get('content-type');
    item.exportDisposition = exp.headers.get('content-disposition');
    item.exportIsBinary = typeof exp.body !== 'object';

    report.entities.push(item);
  }

  console.log(JSON.stringify(report, null, 2));
}

main().catch(e => { console.error('PROBE_FAILED', e && e.stack || e); process.exit(1); });
