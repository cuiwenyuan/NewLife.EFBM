// EFBM 后台页面端到端冒烟：真实登录 -> 逐页 GET -> 断言 200 且页面里没有异常/空壳。
//
// 为什么不用 Playwright：Cube 后台是服务端渲染，页面回归的典型故障是「控制器/视图/菜单改坏后
// 500 或渲染成空壳」，这些在 HTTP 层就能抓到；浏览器层要额外下载 Chromium（CI 里上百 MB），
// 收益主要是前端交互，而本项目后台没有自研 SPA。浏览器级 E2E 留到有前端交互改动时再上。
//
// 用法：node tools/e2e-admin.js [BASE_URL] [用户名] [密码]
// 退出码：0 = 全部通过；1 = 有断言失败；2 = 前置失败（拿不到登录公钥等）

const http = require('http');
const crypto = require('crypto');

const BASE = process.argv[2] || 'http://127.0.0.1:5199';
const USER = process.argv[3] || 'admin';
const PASS = process.argv[4] || 'admin';

// 14 个业务页面：URL 与页面里必须出现的标题（DisplayName）
const PAGES = [
  ['/Efbm/Device', '设备台账'],
  ['/Efbm/DeviceEventRaw', '原始报文'],
  ['/Efbm/WorkOrder', '生产工单'],
  ['/Efbm/ProductionRecord', '生产记录'],
  ['/Efbm/FaultRecord', '故障记录'],
  ['/Efbm/DeadLetter', '死信队列'],
  ['/Efbm/StatusDict', '状态字典'],
  ['/Efbm/AppCredential', '接入凭据'],
  ['/Efbm/DeviceStatusLog', '状态流水'],
  ['/Efbm/ConsumerGroup', '消费组登记'],
  ['/Efbm/QueueMonitor', '消费组监控'],
  ['/Efbm/FieldEvolution', '字段演进'],
  ['/Efbm/EventMaintenance', '数据维护'],
  ['/Efbm/FaultDisposal', '故障处置'],
];

// 页面里出现这些字样，说明服务端抛异常或者渲染成了错误页
const ERROR_MARKERS = ['未处理的异常', '未处理异常', '异常信息', 'Exception Details', 'Server Error', '数据库连接失败'];

let failures = 0;
const pass = (msg) => console.log(`  [PASS] ${msg}`);
const fail = (msg) => {
  failures++;
  console.log(`  [FAIL] ${msg}`);
};

function request(path, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE);
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: { 'Accept-Encoding': 'identity', ...headers },
      },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// 复现魔方登录：先取挑战码公钥（/Admin/User/GetLoginKey），
// 前端 jsencrypt 用 RSA PKCS#1 v1.5 加密密码，提交时必须带上 challengeId 与 pubKey
async function login() {
  const page = await request('/Admin/User/Login');
  if (page.status !== 200) return { error: `登录页状态 ${page.status}` };

  const keyRes = await request('/Admin/User/GetLoginKey');
  if (keyRes.status !== 200) return { error: `取登录公钥返回 ${keyRes.status}` };

  let challenge;
  try {
    challenge = JSON.parse(keyRes.body);
  } catch (e) {
    return { error: `取登录公钥返回的不是 JSON：${keyRes.body.slice(0, 120)}` };
  }
  if (!challenge || challenge.code !== 0 || !challenge.data || !challenge.data.publicKey) {
    return { error: `取登录公钥失败：${keyRes.body.slice(0, 160)}` };
  }

  const pubKey = challenge.data.publicKey;
  const challengeId = challenge.data.challengeId;
  const encrypted = crypto
    .publicEncrypt({ key: pubKey, padding: crypto.constants.RSA_PKCS1_PADDING }, Buffer.from(PASS, 'utf8'))
    .toString('base64');

  const form = new URLSearchParams({
    category: 'Password',
    username: USER,
    password: encrypted,
    challengeId,
    pubKey,
    remember: 'true',
  }).toString();

  const setCookies = page.headers['set-cookie'] || [];
  const res = await request('/Admin/User/Login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(form),
      Cookie: setCookies.map((c) => c.split(';')[0]).join('; '),
    },
    body: form,
  });

  const cookies = [...setCookies, ...(res.headers['set-cookie'] || [])].map((c) => c.split(';')[0]);
  return { res, cookie: cookies.join('; ') };
}

(async () => {
  console.log(`==> 后台页面冒烟：${BASE}`);

  // ① 未登录访问业务页必须被挡到登录页（否则等于后台裸奔）
  const anon = await request('/Efbm/Device');
  const location = anon.headers.location || '';
  if ((anon.status === 302 || anon.status === 301) && /Login/i.test(location)) {
    pass(`未登录访问被重定向到登录页（${anon.status} -> ${location}）`);
  } else if (anon.status === 401 || anon.status === 403) {
    pass(`未登录访问被拒绝（${anon.status}）`);
  } else {
    fail(`未登录访问 /Efbm/Device 返回 ${anon.status}（期望 302 到登录页或 401/403）`);
  }

  // ② 登录
  const auth = await login();
  if (auth.error) {
    console.log(`  [FAIL] 登录失败：${auth.error}`);
    process.exit(2);
  }
  const loginRes = auth.res;
  if (loginRes.status === 302 || loginRes.status === 303 || loginRes.status === 200) {
    pass(`管理员登录成功（${loginRes.status} -> ${loginRes.headers.location || '首页'}）`);
  } else {
    fail(`管理员登录返回 ${loginRes.status}（期望 302/200）`);
  }
  if (!/session|token|auth/i.test(auth.cookie) && !auth.cookie) {
    fail('登录后没拿到任何 Cookie');
  }

  // ③ 逐页检查：状态码 + 标题 + 无异常标记
  for (const [path, title] of PAGES) {
    const res = await request(path, { headers: { Cookie: auth.cookie } });

    if (res.status !== 200) {
      fail(`${path} 返回 ${res.status}（期望 200）`);
      continue;
    }
    if (!res.body.includes(title)) {
      fail(`${path} 页面里找不到标题「${title}」`);
      continue;
    }
    const hit = ERROR_MARKERS.find((m) => res.body.includes(m));
    if (hit) {
      fail(`${path} 页面含异常标记「${hit}」`);
      continue;
    }
    pass(`${path} 200，标题「${title}」，无异常标记`);
  }

  // ④ 健康检查（后台之外唯一必须始终可用的端点）
  const health = await request('/health');
  if (health.status === 200) pass('/health = 200');
  else fail(`/health 返回 ${health.status}`);

  console.log('');
  if (failures === 0) {
    console.log('==> 后台页面冒烟：全部通过');
    process.exit(0);
  }
  console.log(`==> 后台页面冒烟：${failures} 项失败`);
  process.exit(1);
})().catch((e) => {
  console.error(`  冒烟执行异常：${e.stack || e}`);
  process.exit(2);
});
