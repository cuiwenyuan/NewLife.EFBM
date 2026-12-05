// 临时验证：工具栏按钮是否出现在 meta.toolbar，以及能否真正执行
const BASE = 'http://127.0.0.1:5302';
let token = '', cookies = '';

async function call(path, opt = {}) {
  const h = { ...(opt.headers || {}) };
  if (token) h.Authorization = 'Bearer ' + token;
  if (cookies) h.Cookie = cookies;
  const res = await fetch(BASE + path, { ...opt, headers: h });
  const sc = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  if (sc.length) {
    const jar = new Map(cookies ? cookies.split('; ').map(c => [c.split('=')[0], c]) : []);
    for (const c of sc) { const kv = c.split(';')[0]; jar.set(kv.split('=')[0], kv); }
    cookies = [...jar.values()].join('; ');
  }
  const text = await res.text();
  let body = text; try { body = JSON.parse(text); } catch {}
  return { status: res.status, body };
}

(async () => {
  const login = await call('/Auth/Login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin', remember: true }),
  });
  const d = (login.body && login.body.data) || {};
  token = d.accessToken || d.access_token || '';
  console.log('LOGIN', login.status, login.body && login.body.code, 'token=' + (token ? 'yes' : 'no'));

  for (const name of ['DeviceEventRaw', 'DeadLetter']) {
    const m = await call(`/api/Efbm/${name}/meta`);
    const data = (m.body && m.body.data) || {};
    const tb = data.toolbar || data.Toolbar || data.tools || [];
    console.log(`\n${name} meta=${m.status} code=${m.body && m.body.code}`);
    console.log('  data keys:', Object.keys(data).join(','));
    console.log('  toolbar raw:', JSON.stringify(tb).slice(0, 900));
  }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
