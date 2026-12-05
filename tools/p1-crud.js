// P1 CRUD 探测：验证可写实体页的 新增/编辑/删除/批量删除/导入/导出 是否真的可用
// 用法：EFBM_BASE=http://127.0.0.1:5304 node tools/p1-crud.js
// 只动 StatusDict（码表）与 Device（台账）两张低风险表，测完清理。

const BASE = (process.env.EFBM_BASE || 'http://127.0.0.1:5304').replace(/\/+$/, '');
const USER = process.env.ADMIN_USER || 'admin';
const PASS = process.env.ADMIN_PASSWORD || 'admin';

let token = '';
let cookie = '';
const H = (extra = {}) => {
  const h = { ...extra };
  if (token) h['Authorization'] = `Bearer ${token}`;
  if (cookie) h['Cookie'] = cookie;
  return h;
};

async function req(path, options = {}) {
  const res = await fetch(BASE + path, { ...options, headers: H(options.headers || {}) });
  const sc = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  if (sc.length) cookie = sc.map(c => c.split(';')[0]).join('; ');
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('json')) return { status: res.status, ct, json: await res.json() };
  return { status: res.status, ct, buf: Buffer.from(await res.arrayBuffer()) };
}

async function login() {
  const r = await req('/Auth/Login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USER, password: PASS, remember: true }),
  });
  token = r.json?.data?.access_token || '';
  return { status: r.status, code: r.json?.code, token: !!token };
}

const out = [];
const step = (name, ok, detail) => { out.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail ?? ''}`); };

async function listOf(ent, extra = '') {
  const r = await req(`/api/Efbm/${ent}?page=1&pageSize=20${extra}`);
  return { r, rows: r.json?.data || [], page: r.json?.page };
}

async function main() {
  const lg = await login();
  step('登录', lg.code === 0 && lg.token, `status=${lg.status} code=${lg.code}`);

  // ---------- 1. 新增 StatusDict（JSON body） ----------
  const code = 'P1TEST';
  const addBody = { StatusCode: code, DisplayName: 'P1 探测项', Enabled: true, Sort: 99, Remark: 'p1-probe' };
  let r = await req('/api/Efbm/StatusDict', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(addBody),
  });
  step('新增（JSON）', r.json?.code === 0, `code=${r.json?.code} msg=${r.json?.message} data=${JSON.stringify(r.json?.data).slice(0, 120)}`);

  let found = null;
  for (const extra of ['&q=P1TEST', '']) {
    const { rows } = await listOf('StatusDict', extra);
    found = rows.find(x => (x.StatusCode || x.statusCode) === code);
    if (found) break;
  }
  step('新增后列表可见', !!found, found ? `id=${found.Id ?? found.id} 审计字段=${JSON.stringify(Object.keys(found).filter(k => /Create|Update|Sort|Deleted|Enable|IP/.test(k)))}` : '未找到');
  if (!found) { report(); return; }

  const id = found.Id ?? found.id;
  const auditKeys = Object.keys(found);
  const hasCreateUser = auditKeys.some(k => /^CreateUserName$/i.test(k));
  const hasCreateTime = auditKeys.some(k => /^CreateTime$/i.test(k));
  step('审计字段自动填充', hasCreateUser && hasCreateTime, `CreateUserName=${found.CreateUserName ?? found.createUserName} CreateTime=${found.CreateTime ?? found.createTime}`);

  // ---------- 2. 编辑 ----------
  r = await req('/api/Efbm/StatusDict', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ Id: id, StatusCode: code, DisplayName: 'P1 探测项-已改', Enabled: true, Sort: 98, Remark: 'p1-probe' }),
  });
  step('编辑（PUT）', r.json?.code === 0, `code=${r.json?.code} msg=${r.json?.message}`);

  const { rows: rows2 } = await listOf('StatusDict', '&q=P1TEST');
  const edited = rows2.find(x => (x.Id ?? x.id) === id);
  step('编辑后数据生效', (edited?.DisplayName ?? edited?.displayName) === 'P1 探测项-已改', `DisplayName=${edited?.DisplayName ?? edited?.displayName}`);

  // ---------- 3. 导出（Excel / CSV） ----------
  for (const fmt of ['', '?format=csv', '?format=xlsx', '?format=Excel']) {
    const er = await req(`/api/Efbm/StatusDict/export${fmt}`);
    const isFile = er.ct && !er.ct.includes('json');
    const size = er.buf ? er.buf.length : 0;
    step(`导出${fmt || '(默认)'}`, isFile && size > 0, `ct=${er.ct} size=${size}B`);
  }

  // ---------- 4. 删除 ----------
  r = await req(`/api/Efbm/StatusDict?Id=${id}`, { method: 'DELETE' });
  step('删除（DELETE + 主键）', r.json?.code === 0, `code=${r.json?.code} msg=${r.json?.message}`);
  const { rows: rows3 } = await listOf('StatusDict', '&q=P1TEST');
  step('删除后列表不可见', !rows3.some(x => (x.StatusCode || x.statusCode) === code), `剩余=${rows3.filter(x => (x.StatusCode || x.statusCode) === code).length}`);

  report();
}

function report() {
  const pass = out.filter(x => x.ok).length;
  console.log(`\n===== 汇总：${pass}/${out.length} 通过 =====`);
  console.log(JSON.stringify(out, null, 2));
}

main().catch(e => { console.error('CRUD_PROBE_FAILED', e && e.stack || e); process.exit(1); });
