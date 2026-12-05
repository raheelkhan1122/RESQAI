import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'incidents.json');
const PORT = Number(process.env.API_PORT || 4000);
const seed = [
  { id:'RSQ-2048', title:'Flash flood warning', place:'Kalam Valley, Swat', type:'Flood', severity:'Critical', status:'Response active', time:'12 min ago', people:'1,240', coords:[35.494,72.585], color:'#ff765e', area:[[35.52,72.54],[35.53,72.61],[35.48,72.64],[35.46,72.57]], demo:true },
  { id:'RSQ-2047', title:'Landslide reported', place:'Bahrain, Swat', type:'Landslide', severity:'High', status:'Under review', time:'38 min ago', people:'320', coords:[35.207,72.544], color:'#f2b45e', area:[[35.22,72.52],[35.23,72.56],[35.19,72.57],[35.18,72.53]], demo:true },
  { id:'RSQ-2046', title:'Urban fire alert', place:'Hayatabad, Peshawar', type:'Fire', severity:'Medium', status:'Team dispatched', time:'1 hr ago', people:'85', coords:[33.993,71.435], color:'#e9a45b', area:[[34.005,71.42],[34.007,71.45],[33.985,71.452],[33.982,71.425]], demo:true },
  { id:'RSQ-2045', title:'Earthquake report', place:'Mansehra', type:'Earthquake', severity:'Low', status:'Monitoring', time:'2 hrs ago', people:'0 confirmed', coords:[34.333,73.197], color:'#78b9d4', area:[[34.35,73.17],[34.36,73.21],[34.32,73.23],[34.31,73.18]], demo:true }
];
await mkdir(DATA_DIR, { recursive:true });
try { await readFile(DB_FILE, 'utf8'); } catch { await writeFile(DB_FILE, JSON.stringify(seed, null, 2)); }
const readDb = async () => JSON.parse(await readFile(DB_FILE, 'utf8'));
const writeDb = async rows => writeFile(DB_FILE, JSON.stringify(rows, null, 2));
const send = (res, code, body) => { res.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS'}); res.end(JSON.stringify(body)); };
const bodyOf = req => new Promise((resolve,reject)=>{let raw='';req.on('data',c=>raw+=c);req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{});}catch{reject(new Error('Invalid JSON body'));}});});
const server = http.createServer(async (req,res)=>{
  if(req.method==='OPTIONS') return send(res,204,{});
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if(req.method==='GET' && url.pathname==='/api/health') return send(res,200,{ok:true,service:'RESQAI API',timestamp:new Date().toISOString()});
    if(req.method==='GET' && url.pathname==='/api/incidents') {
      let rows=await readDb(); const type=url.searchParams.get('type'); const q=(url.searchParams.get('q')||'').toLowerCase();
      if(type && type!=='All') rows=rows.filter(x=>x.type===type);
      if(q) rows=rows.filter(x=>`${x.id} ${x.title} ${x.place}`.toLowerCase().includes(q));
      return send(res,200,{data:rows,total:rows.length});
    }
    if(req.method==='GET' && url.pathname==='/api/stats') {
      const rows=await readDb(); return send(res,200,{total:rows.length,needsAttention:rows.filter(x=>['Critical','High'].includes(x.severity)).length,responding:rows.filter(x=>/active|dispatched/i.test(x.status)).length,resolved:rows.filter(x=>/resolved/i.test(x.status)).length});
    }
    if(req.method==='POST' && url.pathname==='/api/incidents') {
      const input=await bodyOf(req); const required=['title','place','type','severity'];
      const missing=required.filter(k=>!String(input[k]||'').trim()); if(missing.length) return send(res,400,{error:`Missing required fields: ${missing.join(', ')}`});
      const coords=Array.isArray(input.coords)&&input.coords.length===2&&input.coords.every(Number.isFinite)&&Math.abs(input.coords[0])<=90&&Math.abs(input.coords[1])<=180?input.coords:null;
      const colors={Critical:'#ff765e',High:'#f2b45e',Medium:'#e9a45b',Low:'#78b9d4'};
      const now=new Date(); const row={id:`RSQ-${Date.now().toString().slice(-6)}`,title:String(input.title).trim(),place:String(input.place).trim(),type:String(input.type),severity:String(input.severity),status:'Under review',time:'Just now',people:String(input.people||'Not assessed'),coords,area:[],color:colors[input.severity]||colors.Medium,demo:false,createdAt:now.toISOString()};
      const rows=await readDb(); rows.unshift(row); await writeDb(rows); return send(res,201,{data:row});
    }
    const match=url.pathname.match(/^\/api\/incidents\/([^/]+)$/);
    if(req.method==='PATCH' && match) {
      const input=await bodyOf(req); const rows=await readDb(); const index=rows.findIndex(x=>x.id===decodeURIComponent(match[1]));
      if(index<0) return send(res,404,{error:'Incident not found'});
      const allowed=['status','severity','people']; for(const key of allowed) if(input[key]!==undefined) rows[index][key]=String(input[key]);
      await writeDb(rows); return send(res,200,{data:rows[index]});
    }
    return send(res,404,{error:'Route not found'});
  } catch(err) { return send(res,400,{error:err.message||'Request failed'}); }
});
server.listen(PORT,'0.0.0.0',()=>console.log(`RESQAI API listening on http://localhost:${PORT}`));
