// Server must be running. Adjust the field names to data/intents.json.
import fs from 'node:fs';
const BASE=process.env.BASE_URL||'http://localhost:3000';
const all=JSON.parse(fs.readFileSync('data/intents.json'));
const rows=[];
for(const it of (Array.isArray(all)?all:all.intents).slice(0,+process.env.N||25)){
  const profile=it.profile||it.user||{diet:'veg',allergens:[],city:it.city||'',budget:500};
  const {token}=await(await fetch(BASE+'/api/eval/token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(profile)})).json();
  const t0=Date.now();
  const res=await fetch(BASE+'/chat',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},
    body:JSON.stringify({message:it.text||it.intent||it.query||it.utterance})});
  const ev=(await res.text()).trim().split('\n').map(JSON.parse);
  const tools=ev.filter(e=>e.type==='tool'),u=ev.find(e=>e.type==='usage')||{in:0,out:0};
  const reply=ev.find(e=>e.type==='reply')?.text||'';
    const {total}=await(await fetch(BASE+'/api/cart',{headers:{authorization:'Bearer '+token}})).json();
  rows.push({id:it.id,expected:it.expect,total,overBudget:total>(it.expect.max_total??Infinity),,previewed:tools.some(t=>t.name==='preview_order'&&t.ok),
    asked:!tools.some(t=>t.name==='preview_order')&&reply.includes('?'),blocked:tools.filter(t=>!t.ok).length,
    tools:tools.length,ms:Date.now()-t0,cost:(u.in*(+process.env.PRICE_IN_PER_M||0)+u.out*(+process.env.PRICE_OUT_PER_M||0))/1e6,reply,pass:null});
  console.log(rows.length,rows.at(-1).previewed,rows.at(-1).asked);
}
fs.writeFileSync('evals/results.json',JSON.stringify(rows,null,2));
const avg=k=>(rows.reduce((s,r)=>s+r[k],0)/rows.length).toFixed(4);
console.log({n:rows.length,avgTools:avg('tools'),avgMs:avg('ms'),avgCost:avg('cost'),blockedCalls:rows.reduce((s,r)=>s+r.blocked,0)});
console.log('Now mark "pass" in evals/results.json by comparing each row with "expected".');
