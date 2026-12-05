// P3 身份权限探针：登录令牌是什么、工具条按什么过滤、操作人取到什么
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
  let body = text; try { body = JSON.parse(text); } catch { }
  return { status: res.status, body };
}

function decode(t) {
  const p = String(t).split('.');
  if (p.length !== 3) return null;
  try { return JSON.parse(Buffer.from(p[1], 'base64url').toString('utf8')); } catch { return null; }
}

(async () => {
  const login = await call('/Auth/Login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin', remember: true }),
  });
  const d = (login.body && login.body.data) || {};
  token = d.accessToken || d.access_token || '';
  console.log('LOGIN', login.status, login.body && login.body.code);
  console.log('  data keys:', Object.keys(d).join(','));
  console.log('  token len:', token.length, 'jwtParts:', token.split('.').length);
  console.log('  token format:', token.slice(0, 12) + '...');
  const payload = decode(token);
  console.log('  payload:', payload ? JSON.stringify(payload).slice(0, 500) : '(非 JWT)');
  console.log('  cookie:', cookies.slice(0, 200));

  const info = await call('/Auth/Info');
  console.log('\nINFO', info.status, JSON.stringify(info.body).slice(0, 800));

  for (const name of ['FieldEvolution', 'DeviceEventRaw']) {
    const m = await call(`/api/Efbm/${name}/meta`);
    const data = (m.body && m.body.data) || {};
    console.log(`\n${name} meta=${m.status} code=${m.body && m.body.code}`);
    console.log('  data keys:', Object.keys(data).join(','));
    const tb = data.toolbar || data.Toolbar || [];
    console.log('  toolbar:', JSON.stringify(tb).slice(0, 1200));
    console.log('  permissions:', JSON.stringify(data.permissions || data.perms || data.actions || null));
  }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
