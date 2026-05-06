const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');

const productRoutes = require('./src/routes/products');
const userRoutes = require('./src/routes/users');
const analyticsRoutes = require('./src/routes/analytics');
const uploadRoutes = require('./src/routes/upload');
const webhookRoutes = require('./src/routes/webhooks');
const { errorHandler } = require('./src/middleware/errorHandler');
const { requestLogger } = require('./src/middleware/requestLogger');
const { cacheMiddleware } = require('./src/middleware/cache');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.ALLOWED_ORIGINS || '*' }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined'));
app.use((req, res, next) => { req.id = uuidv4(); res.setHeader('X-Request-ID', req.id); next(); });

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: parseInt(process.env.RATE_LIMIT_MAX || '100') });
app.use('/api/', limiter);
app.use(requestLogger);

app.get('/health', (req, res) => {
  const m = process.memoryUsage();
  res.json({
    status: 'ok', uptime: process.uptime(), nodeVersion: process.version,
    memory: { heapUsed: `${Math.round(m.heapUsed / 1024 / 1024)}MB`, heapTotal: `${Math.round(m.heapTotal / 1024 / 1024)}MB`, rss: `${Math.round(m.rss / 1024 / 1024)}MB` },
    env: process.env.NODE_ENV || 'development',
  });
});

app.use('/api/products', cacheMiddleware(60), productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/webhooks', webhookRoutes);

// ── HTML Dashboard ────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  const nodeVer = process.version;
  const env = process.env.NODE_ENV || 'development';
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cloudways Express Stress App</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f0f4f8;color:#1D3557}
header{background:#1D3557;color:#fff;padding:18px 28px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header h1{font-size:18px;font-weight:700}
.dot{width:9px;height:9px;border-radius:50%;background:#4ade80;display:inline-block;margin-right:6px;animation:p 2s infinite}
@keyframes p{0%,100%{opacity:1}50%{opacity:.3}}
.wrap{max-width:1100px;margin:0 auto;padding:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-bottom:22px}
.card{background:#fff;border-radius:10px;padding:18px;box-shadow:0 2px 8px rgba(0,0,0,.07)}
.card h3{font-size:11px;color:#888;text-transform:uppercase;letter-spacing:.05em;margin-bottom:10px}
.big{font-size:26px;font-weight:700}
.sub{font-size:11px;color:#aaa;margin-top:3px}
h2{font-size:15px;margin-bottom:14px}
.section{background:#fff;border-radius:10px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,.07);margin-bottom:20px}
.ep{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #f5f5f5;flex-wrap:wrap}
.ep:last-child{border:none}
.m{padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;min-width:44px;text-align:center}
.GET{background:#d1fae5;color:#065f46}.POST{background:#dbeafe;color:#1e40af}
.path{font-family:monospace;font-size:12px;flex:1}
.desc{font-size:11px;color:#999}
.btn{padding:5px 12px;border:none;border-radius:5px;cursor:pointer;font-size:11px;background:#1D3557;color:#fff}
.btn:hover{background:#457B9D}
.sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.sbtn{padding:12px;border:1px solid #e2e8f0;border-radius:8px;cursor:pointer;background:#fff;text-align:left;transition:border .15s}
.sbtn:hover{border-color:#457B9D;background:#f8fafc}
.sbtn b{display:block;font-size:12px;margin-bottom:3px}
.sbtn small{font-size:11px;color:#999}
.res-wrap{background:#1a1a2e;border-radius:10px;padding:18px}
.res-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.res-top span{font-size:14px;color:#fff;font-weight:600}
pre{color:#93c5fd;font-size:11px;max-height:280px;overflow-y:auto;white-space:pre-wrap;word-break:break-all}
.tag{padding:2px 8px;border-radius:4px;font-size:10px;font-weight:600;background:#d1fae5;color:#065f46}
.tag.e{background:#fee2e2;color:#991b1b}
</style>
</head>
<body>
<header>
  <h1>⚡ Cloudways Express Stress App</h1>
  <span style="font-size:13px"><span class="dot"></span>Port ${PORT} &nbsp;·&nbsp; ${nodeVer} &nbsp;·&nbsp; ${env}</span>
</header>
<div class="wrap">

  <div class="grid">
    <div class="card"><h3>Server Status</h3><div class="big" style="color:#1D9E75">Online</div><div class="sub">All systems running</div></div>
    <div class="card"><h3>Uptime</h3><div class="big" id="up">—</div><div class="sub">Since last restart</div></div>
    <div class="card"><h3>Heap Memory</h3><div class="big" id="mem">—</div><div class="sub">Used / Total</div></div>
    <div class="card"><h3>Environment</h3><div class="big" style="font-size:16px;padding-top:4px">${env}</div><div class="sub">NODE_ENV</div></div>
  </div>

  <div class="section">
    <h2>🔥 Stress Tests</h2>
    <div class="sgrid">
      <button class="sbtn" onclick="hit('/api/analytics/stats')"><b>Aggregation Query</b><small>Heavy aggregation across 1000 records</small></button>
      <button class="sbtn" onclick="hit('/api/analytics/heavy?ms=1000')"><b>CPU Stress — 1s block</b><small>Blocks CPU for 1 second</small></button>
      <button class="sbtn" onclick="hit('/api/analytics/memory?mb=50')"><b>Memory Stress — 50MB</b><small>Allocate then free 50MB</small></button>
      <button class="sbtn" onclick="hit('/api/analytics/concurrent')"><b>Concurrent Queries</b><small>5 parallel DB queries at once</small></button>
      <button class="sbtn" onclick="hit('/api/products/bulk/export')"><b>CSV Export</b><small>Generate CSV from 500 products</small></button>
      <button class="sbtn" onclick="concurrent50()"><b>50 Concurrent Requests</b><small>Fire 50 API calls simultaneously</small></button>
      <button class="sbtn" onclick="rapidFire()"><b>Rapid Fire — 100 req</b><small>100 requests as fast as possible</small></button>
      <button class="sbtn" style="border-color:#fca5a5" onclick="sustained()"><b>Sustained Load — 30s</b><small>Continuous requests for 30 seconds</small></button>
    </div>
  </div>

  <div class="section">
    <h2>📡 API Endpoints</h2>
    ${[
      ['GET','/api/products?page=1&limit=10','Paginated list with filters'],
      ['GET','/api/products/1','Single product + related'],
      ['GET','/api/products?search=widget&category=Electronics','Search and filter'],
      ['GET','/api/users?page=1&limit=10','User list'],
      ['GET','/api/users/1/activity','User activity log'],
      ['GET','/api/analytics/stats','Aggregation stats'],
      ['GET','/api/analytics/heavy?ms=500','CPU stress — 500ms'],
      ['GET','/api/analytics/memory?mb=20','Memory — 20MB'],
      ['GET','/api/analytics/concurrent','5 parallel queries'],
      ['GET','/api/webhooks/logs','Webhook log'],
      ['GET','/health','Server health + memory'],
    ].map(([m,p,d]) => `<div class="ep">
      <span class="m ${m}">${m}</span>
      <span class="path">${p}</span>
      <span class="desc">${d}</span>
      <button class="btn" onclick="hit('${p}')">Run ▶</button>
    </div>`).join('')}
  </div>

  <div class="res-wrap">
    <div class="res-top">
      <span>📟 Response</span>
      <span id="rtag"></span>
    </div>
    <pre id="res">Click any button to see the response here...</pre>
  </div>

</div>
<script>
let stop = false;
async function hit(url) {
  const el = document.getElementById('res');
  const tag = document.getElementById('rtag');
  el.textContent = 'Fetching ' + url + ' ...';
  tag.textContent = '';
  const t = Date.now();
  try {
    const r = await fetch(url);
    const txt = await r.text();
    let data;
    try { data = JSON.parse(txt); } catch { data = txt; }
    const dur = Date.now() - t;
    tag.textContent = r.status + ' · ' + dur + 'ms';
    tag.className = 'tag' + (r.ok ? '' : ' e');
    el.textContent = typeof data === 'string' ? data.slice(0, 2000) : JSON.stringify(data, null, 2);
  } catch(e) {
    el.textContent = 'Error: ' + e.message;
    tag.textContent = 'FAILED'; tag.className = 'tag e';
  }
}
async function concurrent50() {
  const el = document.getElementById('res');
  el.textContent = 'Firing 50 concurrent requests...';
  const t = Date.now();
  const r = await Promise.allSettled(Array.from({length:50},(_,i) => fetch('/api/products?page='+(i%5+1)+'&limit=5').then(r=>r.status)));
  const ok = r.filter(x=>x.value===200).length;
  el.textContent = JSON.stringify({total:50,succeeded:ok,failed:50-ok,duration:(Date.now()-t)+'ms'},null,2);
  document.getElementById('rtag').textContent = 'Done'; document.getElementById('rtag').className='tag';
}
async function rapidFire() {
  const el = document.getElementById('res');
  let ok=0,fail=0;
  for(let i=0;i<100;i++){
    try{await fetch('/health');ok++;}catch{fail++;}
    if(i%10===0)el.textContent='Rapid fire: '+(i+1)+'/100 · ok:'+ok;
  }
  el.textContent=JSON.stringify({total:100,succeeded:ok,failed:fail},null,2);
}
async function sustained() {
  stop=false;
  const el=document.getElementById('res');
  let count=0,errors=0;
  const end=Date.now()+30000;
  while(Date.now()<end&&!stop){
    try{await fetch('/api/analytics/stats');count++;}catch{errors++;}
    el.textContent='Sustained: '+count+' req · '+errors+' errors · '+Math.round((Date.now()-(end-30000))/1000)+'s / 30s\\n(Run again to stop)';
  }
  el.textContent=JSON.stringify({requests:count,errors,duration:'30s'},null,2);
}
async function refresh(){
  try{
    const h=await fetch('/health').then(r=>r.json());
    document.getElementById('up').textContent=Math.floor(h.uptime)+'s';
    document.getElementById('mem').textContent=h.memory.heapUsed+' / '+h.memory.heapTotal;
  }catch(e){}
}
refresh();setInterval(refresh,5000);
</script>
</body></html>`);
});

app.use((req, res) => res.status(404).json({ error: 'Not found', path: req.path }));
app.use(errorHandler);

app.listen(PORT, () => console.log(`Express app → http://localhost:${PORT}`));
module.exports = app;
