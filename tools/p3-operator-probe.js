// P3-A：操作人来源验证。分别用「仅 Bearer」「仅 Cookie」发一次写请求，看落库的操作人是谁。
const BASE = 'http://127.0.0.1:5302';
let token = '', cookies = '';

async function raw(path, opt = {}, useToken = true, useCookie = true) {
  const h = { ...(opt.headers || {}) };
  if (useToken && token) h.Authorization = 'Bearer ' + token;
  if (useCookie && cookies) h.Cookie = cookies;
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

function form(o) {
  const b = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) b.append(k, v == null ? '' : String(v));
  return b;
}

(async () => {
  const login = await raw('/Auth/Login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin', remember: true }),
  }, false, false);
  const d = (login.body && login.body.data) || {};
  token = d.accessToken || d.access_token || '';
  console.log('LOGIN', login.status, 'token=' + (token ? 'yes' : 'no'), 'cookie=' + (cookies ? 'yes' : 'no'));

  // A1：仅 Bearer（模拟 SPA / 静态页）
  const a1 = await raw('/api/Efbm/FieldEvolution/Register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Confirm': 'Register' },
    body: form({ event: 'order.created', fieldName: 'probe_bearer', displayName: '探针-Bearer', jsonType: 'String' }),
  }, true, false);
  console.log('A1 bearer-only:', a1.status, JSON.stringify(a1.body).slice(0, 300));

  // A2：仅 Cookie（模拟老 MVC 页面的会话态）
  const a2 = await raw('/api/Efbm/FieldEvolution/Register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Confirm': 'Register' },
    body: form({ event: 'order.created', fieldName: 'probe_cookie', displayName: '探针-Cookie', jsonType: 'String' }),
  }, false, true);
  console.log('A2 cookie-only:', a2.status, JSON.stringify(a2.body).slice(0, 300));

  // A3：两者都不带，确认应当 401
  const a3 = await raw('/api/Efbm/FieldEvolution/Register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Confirm': 'Register' },
    body: form({ event: 'order.created', fieldName: 'probe_anon', displayName: '探针-匿名', jsonType: 'String' }),
  }, false, false);
  console.log('A3 anonymous:', a3.status, JSON.stringify(a3.body).slice(0, 200));

  // A4：带 Bearer 读审计日志接口，看服务端对操作人的口径
  const scan = await raw('/api/Efbm/FieldEvolution/Scan?days=7&maxRows=10', {}, true, false);
  console.log('A4 scan:', scan.status, JSON.stringify(scan.body).slice(0, 160));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
