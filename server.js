// Zero-dependency Node server: dashboard + Meta webhook shape + /simulate demo.
const http = require('node:http');
const { ReminderBot } = require('./reminders');
const bot = new ReminderBot({ shopName: process.env.SHOP_NAME || 'Coding Solution 24' });
const inDays = (n) => new Date(Date.now() + n*86400000).toISOString().slice(0,10);
bot.addInvoice({ id:'INV-1', customer:'Ali', phone:'+923001111111', amount:15000, dueDate:inDays(2) });
bot.addInvoice({ id:'INV-2', customer:'Sara', phone:'+923002222222', amount:8000, dueDate:inDays(-3) });
const json = (res,obj,code=200)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj));};
const body = (req)=>new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch{r({})}});});
http.createServer(async (req,res)=>{
  const url = new URL(req.url,'http://x');
  if (url.pathname==='/webhook' && req.method==='GET') {
    if (url.searchParams.get('hub.verify_token')===process.env.WHATSAPP_VERIFY_TOKEN)
      return res.end(url.searchParams.get('hub.challenge')||'');
    res.writeHead(403); return res.end('bad verify token');
  }
  if (url.pathname==='/webhook' && req.method==='POST') {
    const b = await body(req);
    const msg = b?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (msg?.text?.body) console.log('reply:', bot.handleReply('+'+msg.from, msg.text.body));
    return json(res,{ok:true});
  }
  if (url.pathname==='/simulate' && req.method==='POST') {
    const b = await body(req);
    if (b.action==='runDaily') return json(res,{sent:bot.runDaily(b.date?new Date(b.date):new Date())});
    return json(res,{reply:bot.handleReply(b.phone||'+923001111111', b.text||'')});
  }
  if (url.pathname==='/api/stats') return json(res,bot.summary());
  const s = bot.summary();
  res.writeHead(200,{'Content-Type':'text/html'});
  res.end(`<h1>Payment Reminders — ${bot.shopName}</h1><p>Open: ${s.open} · Paid: ${s.paid} · Overdue: ${s.overdue}</p><p>Outstanding: PKR ${s.outstanding.toLocaleString()} · Collected: PKR ${s.collected.toLocaleString()}</p><p>POST /simulate {"action":"runDaily"} or {"phone":"+923001111111","text":"PAID INV-1"}</p>`);
}).listen(process.env.PORT||3000,()=>console.log('listening on',process.env.PORT||3000));
