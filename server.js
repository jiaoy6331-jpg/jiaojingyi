const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = process.env.PORT || 3000;
const sessions = new Map();

const seed = {
  settings: { brandName: 'SECOND LOOP', eyebrow: 'EXAMPLE BRAND · 示例品牌', heroTitle: 'Old pieces. New stories.', heroText: '精选有年代感的衣物，让每一件被好好穿过的东西继续生活。', contactWechat: 'secondloop_demo', contactPhone: '138 0000 0000', address: '上海 · 安福路附近（示例地址）', heroImage: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=1800&q=85' },
  products: [
    { id: 'p1', name: '1990s 美式工装夹克', brand: 'Carhartt（示例）', era: '1990s', size: 'L', condition: '轻微使用感', flaws: '袖口有轻微褪色，见细节图', measurements: '肩宽 52 / 胸围 124 / 衣长 72 cm', price: 699, status: '在售', published: true, tags: ['工装', '夹克'], images: ['https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=85'] },
    { id: 'p2', name: 'Levi\'s 501 复古牛仔裤', brand: 'Levi\'s（示例）', era: '1980s', size: 'W32 L30', condition: '自然做旧', flaws: '膝盖处有自然磨白', measurements: '腰围 82 / 裤长 101 / 裤脚 20 cm', price: 499, status: '在售', published: true, tags: ['牛仔', '裤装'], images: ['https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1000&q=85'] },
    { id: 'p3', name: '90s 校园运动卫衣', brand: 'Champion（示例）', era: '1990s', size: 'XL', condition: '良好', flaws: '领口有轻微毛边', measurements: '肩宽 58 / 胸围 132 / 衣长 75 cm', price: 329, status: '已售出', published: true, tags: ['卫衣', '运动'], images: ['https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=85'] }
  ],
  events: [{ id: 'e1', title: '周末店内上新 · 现场可试穿', date: '本周六 14:00 — 20:00', body: '来店里看看新到的工装、牛仔和运动古着。示例活动，可在后台编辑。', image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85', published: true }]
};

function ensureDb() { if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR); if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2)); }
function readDb() { ensureDb(); return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
function writeDb(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); }
function body(req) { return new Promise((resolve, reject) => { let b=''; req.on('data', c => { b += c; if (b.length > 15e6) req.destroy(); }); req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch { reject(new Error('invalid json')); } }); req.on('error', reject); }); }
function cookie(req, name) { const m = (req.headers.cookie || '').match(new RegExp('(?:^|; )' + name + '=([^;]+)')); return m && decodeURIComponent(m[1]); }
function auth(req) { const token = cookie(req, 'vintage_session'); return token && sessions.has(token); }
function id(prefix) { return prefix + crypto.randomBytes(5).toString('hex'); }
function serveFile(req, res) { const requestPath = req.url.split('?')[0]; const rel = (requestPath === '/' || requestPath === '/admin' || requestPath === '/admin/') ? '/index.html' : requestPath; const file = path.normalize(path.join(PUBLIC, rel)); if (!file.startsWith(PUBLIC)) return json(res, 403, {error:'forbidden'}); fs.readFile(file, (e, data) => { if (e) return json(res,404,{error:'not found'}); const ext = path.extname(file); const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'}; res.writeHead(200, {'Content-Type': types[ext] || 'application/octet-stream'}); res.end(data); }); }

ensureDb();
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`); const route = url.pathname; const db = readDb();
    if (req.method === 'GET' && route === '/api/public') return json(res,200,{ settings: db.settings, products: db.products.filter(p=>p.published), events: db.events.filter(e=>e.published) });
    if (req.method === 'POST' && route === '/api/login') { const data = await body(req); if (data.username !== (process.env.ADMIN_USER || 'admin') || data.password !== (process.env.ADMIN_PASSWORD || 'vintage-demo-2026')) return json(res,401,{error:'账号或密码不正确'}); const token = crypto.randomBytes(32).toString('hex'); sessions.set(token, Date.now()); res.writeHead(200, {'Content-Type':'application/json','Set-Cookie':`vintage_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`}); return res.end(JSON.stringify({ok:true})); }
    if (req.method === 'POST' && route === '/api/logout') { const t=cookie(req,'vintage_session'); sessions.delete(t); res.writeHead(200, {'Set-Cookie':'vintage_session=; Max-Age=0; Path=/'}); return res.end('{}'); }
    if (route.startsWith('/api/admin') && !auth(req)) return json(res,401,{error:'请先登录后台'});
    if (req.method === 'GET' && route === '/api/admin') return json(res,200,db);
    if (req.method === 'PUT' && route === '/api/admin/settings') { db.settings = {...db.settings, ...(await body(req))}; writeDb(db); return json(res,200,db.settings); }
    if (req.method === 'POST' && route === '/api/admin/products') { const p=await body(req); const product={...p,id:id('p_'),published:p.published!==false,images:Array.isArray(p.images)?p.images:[]}; db.products.unshift(product); writeDb(db); return json(res,201,product); }
    if (req.method === 'PUT' && route.startsWith('/api/admin/products/')) { const productId=route.split('/').pop(); const index=db.products.findIndex(p=>p.id===productId); if(index<0)return json(res,404,{error:'商品不存在'}); db.products[index]={...db.products[index],...(await body(req))}; writeDb(db); return json(res,200,db.products[index]); }
    if (req.method === 'DELETE' && route.startsWith('/api/admin/products/')) { const productId=route.split('/').pop(); db.products=db.products.filter(p=>p.id!==productId); writeDb(db); return json(res,200,{ok:true}); }
    if (req.method === 'POST' && route === '/api/admin/events') { const e=await body(req); const event={...e,id:id('e_'),published:e.published!==false}; db.events.unshift(event); writeDb(db); return json(res,201,event); }
    if (req.method === 'PUT' && route.startsWith('/api/admin/events/')) { const eventId=route.split('/').pop(); const i=db.events.findIndex(e=>e.id===eventId); if(i<0)return json(res,404,{error:'活动不存在'}); db.events[i]={...db.events[i],...(await body(req))}; writeDb(db); return json(res,200,db.events[i]); }
    if (req.method === 'DELETE' && route.startsWith('/api/admin/events/')) { const eventId=route.split('/').pop(); db.events=db.events.filter(e=>e.id!==eventId); writeDb(db); return json(res,200,{ok:true}); }
    if (route.startsWith('/api/')) return json(res,404,{error:'not found'}); serveFile(req,res);
  } catch (e) { json(res,400,{error:e.message || '请求失败'}); }
});
server.listen(PORT, '0.0.0.0', () => console.log(`Vintage Archive Studio running at http://localhost:${PORT}`));
