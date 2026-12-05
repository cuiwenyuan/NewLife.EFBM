// 数据维护静态页的 5 个动作端到端验证（与页面发出的请求完全一致）
const BASE = 'http://127.0.0.1:5302';
const P = '/api/Efbm/EventMaintenance';
let token = '';

async function call(action, body, confirmName) {
  const h = {
    'Content-Type': 'application/x-www-form-urlencoded',
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: 'Bearer ' + token,
  };
  if (confirmName) h['X-Confirm'] = confirmName;
  const r = await fetch(BASE + P + '/' + action, { method: 'POST', headers: h, body: new URLSearchParams(body) });
  const t = await r.text();
  let b = t; try { b = JSON.parse(t); } catch {}
  return { status: r.status, body: b };
}

(async () => {
  const l = await fetch(BASE + '/Auth/Login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin', remember: true }),
  }).then(r => r.json()).catch(() => ({}));
  token = (l.data && (l.data.accessToken || l.data.access_token)) || '';
  console.log('login', l.code, 'token=' + (token ? 'yes' : 'no'));

  const from = '2026-12-01T00:00';
  const to = '2026-12-31T23:59';

  // 1) 按区间重放（需要 X-Confirm）
  const a = await call('ReplayRange', { from, to, limit: 10 }, 'ReplayRange');
  console.log('ReplayRange ', a.status, JSON.stringify(a.body).slice(0, 200));

  // 缺确认头应被拒
  const a2 = await call('ReplayRange', { from, to, limit: 10 });
  console.log('ReplayRange(no-confirm) ', a2.status, JSON.stringify(a2.body).slice(0, 160));

  // 2) 标记
  const b = await call('Mark', { id: 1, status: 2, remark: 'P2 静态页验证' });
  console.log('Mark        ', b.status, JSON.stringify(b.body).slice(0, 160));

  // 3) 导出（拿凭证）
  const c = await call('Export', { from, to });
  console.log('Export      ', c.status, JSON.stringify(c.body).slice(0, 300));
  const ticket = c.body && c.body.data && c.body.data.ticketId;

  // 4) 下载
  if (ticket) {
    const d = await fetch(BASE + P + '/Download?ticketId=' + encodeURIComponent(ticket), { headers: { Authorization: 'Bearer ' + token } });
    const buf = await d.arrayBuffer();
    console.log('Download    ', d.status, d.headers.get('content-type'), buf.byteLength + 'B');
  }

  // 5) 清理
  if (ticket) {
    const e = await call('Cleanup', { ticketId: ticket }, 'Cleanup');
    console.log('Cleanup     ', e.status, JSON.stringify(e.body).slice(0, 240));
  }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
