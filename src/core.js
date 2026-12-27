// All business rules. REST, MCP and Genie all pass through here.
import fs from 'node:fs'; import crypto from 'node:crypto';
import {restaurants,dishes,norm} from './data.js';
const FILE='state.json';
export const db=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{users:{},tokens:{},carts:{},previews:{},orders:{}};
export const save=()=>fs.writeFileSync(FILE,JSON.stringify(db));
export class Rule extends Error{}
const fail=m=>{throw new Rule(m)};
const id=()=>crypto.randomUUID();
const hash=(p,salt)=>crypto.scryptSync(p,salt,32).toString('hex');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');

export function createUser(p){
  const diet=p.diet||'nonveg'; if(!['veg','jain','eggetarian','nonveg'].includes(diet))fail('Invalid diet');
  const u={id:id(),email:p.email||null,diet,allergens:[p.allergens||[]].flat().map(norm),city:p.city||'',
    address:p.address||p.city||'',budget:Number(p.budget)||500,lat:p.lat??null,lng:p.lng??null};
  if(p.password){u.salt=id();u.pass=hash(p.password,u.salt)}
  db.users[u.id]=u; save(); return u;
}
export function issueToken(u){const t=crypto.randomBytes(24).toString('hex');db.tokens[sha(t)]=u.id;save();return t}
export const userFor=t=>db.users[db.tokens[sha(t||'')]];
export function signup(p){if(!p.email||String(p.password||'').length<8)fail('Email and 8+ character password required');
  if(Object.values(db.users).some(u=>u.email===p.email))fail('Email already registered');return issueToken(createUser(p))}
export function login({email,password}){const u=Object.values(db.users).find(u=>u.email===email);
  if(!u?.pass||hash(String(password),u.salt)!==u.pass)fail('Wrong email or password');return issueToken(u)}

export function blocked(u,d){
  if(u.diet==='veg'&&(!d.veg||d.egg))return 'not vegetarian';
  if(u.diet==='jain'&&(!d.jain||d.egg))return 'not Jain-friendly';
  if(u.diet==='eggetarian'&&!d.veg&&!d.egg)return 'not eggetarian';
  if(u.allergens.length){ if(!d.allergens)return 'allergen information missing';
    const hit=d.allergens.find(a=>u.allergens.includes(a)||(u.allergens.includes('nut')&&/nut|cashew|almond/.test(a)));
    if(hit)return `contains ${hit}`; }
  return null;
}
export function isOpen(r){
  if(r.open!==undefined)return ![false,0,'false','no','0','False'].includes(r.open);
  if(!r.from||!r.to)return true;
  const now=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
  const f=String(r.from).padStart(5,'0'),t=String(r.to).padStart(5,'0');
  return f<=t?now>=f&&now<t:now>=f||now<t;
}
const inCity=(u,r)=>!u.city||!r.city||r.city.toLowerCase()===u.city.toLowerCase();
function km(u,r){
  let {lat,lng}=u;
  if(lat==null){const c=[...restaurants.values()].filter(x=>inCity(u,x)&&x.lat);
    lat=c.reduce((s,x)=>s+x.lat,0)/c.length;lng=c.reduce((s,x)=>s+x.lng,0)/c.length}
  const R=Math.PI/180,a=Math.sin((r.lat-lat)*R/2)**2+Math.cos(lat*R)*Math.cos(r.lat*R)*Math.sin((r.lng-lng)*R/2)**2;
  const k=12742*Math.asin(Math.sqrt(a)); return Number.isFinite(k)?k:4;
}
const eta=(u,r,prep)=>Math.round(prep+km(u,r)*3);
const view=(u,d)=>({dish_id:d.id,name:d.name,price:d.price,veg:d.veg,spice:d.spice,eta_min:eta(u,restaurants.get(d.restaurant_id),d.prep)});

export function search(u,f={}){
  const q=(f.query||'').toLowerCase(),max=f.max_price??u.budget,out=[];
  for(const r of restaurants.values()){
    if(!inCity(u,r)||!isOpen(r)||r.rating<(f.min_rating||0))continue;
    if(f.cuisine&&!r.cuisine.toLowerCase().includes(f.cuisine.toLowerCase()))continue;
    const hits=[...dishes.values()].filter(d=>d.restaurant_id===r.id&&!blocked(u,d)&&d.price<=max&&(!f.veg||d.veg)
      &&(!q||`${d.name} ${r.name} ${r.cuisine}`.toLowerCase().includes(q))
      &&(!f.min_spice||+d.spice>=f.min_spice)
      &&(!f.max_eta||eta(u,r,d.prep)<=f.max_eta)).slice(0,3);
    if(hits.length)out.push({restaurant_id:r.id,name:r.name,cuisine:r.cuisine,rating:r.rating,dishes:hits.map(d=>view(u,d))});
  }
  return {restaurants:out.sort((a,b)=>b.rating-a.rating).slice(0,8)};
}
export function menu(u,{restaurant_id}){
  const r=restaurants.get(restaurant_id)||fail('No such restaurant');
  return {restaurant_id,name:r.name,open:isOpen(r),
    dishes:[...dishes.values()].filter(d=>d.restaurant_id===restaurant_id&&!blocked(u,d)).map(d=>view(u,d))};
}
export function cart(u){
  const items=(db.carts[u.id]||[]).map(i=>{const d=dishes.get(i.dish_id);
    return {dish_id:d.id,name:d.name,quantity:i.quantity,price:d.price,line_total:d.price*i.quantity}});
  return {items,total:items.reduce((s,i)=>s+i.line_total,0)};
}
export function addToCart(u,{dish_id,quantity=1}){
  const d=dishes.get(dish_id)||fail('No such dish');
  let c=(db.carts[u.id]||[]).filter(i=>i.dish_id!==dish_id);
  if(quantity>0){
    const why=blocked(u,d); if(why)fail(`Blocked: ${d.name} is ${why}`);
    const r=restaurants.get(d.restaurant_id);
    if(!inCity(u,r))fail('Restaurant does not deliver to your city');
    if(!isOpen(r))fail('Restaurant is closed');
    if(c.some(i=>dishes.get(i.dish_id).restaurant_id!==d.restaurant_id))fail('Cart has another restaurant. Remove those items (quantity 0) first.');
    c.push({dish_id,quantity});
  }
  db.carts[u.id]=c; save(); return cart(u);
}
function validate(u){
  const c=cart(u); if(!c.items.length)fail('Cart is empty');
  for(const i of db.carts[u.id]){const d=dishes.get(i.dish_id),why=blocked(u,d);
    if(why)fail(`Blocked: ${d.name} is ${why}`);
    if(!isOpen(restaurants.get(d.restaurant_id)))fail('Restaurant is closed');}
  return c;
}
const fingerprint=(u,c)=>sha(JSON.stringify([c,u.address]));
export function preview(u){
  const c=validate(u),confirmation_id=id();
  db.previews[confirmation_id]={user:u.id,hash:fingerprint(u,c),expires:Date.now()+5*60e3};save();
  return {...c,confirmation_id,expires_in_sec:300,address:u.address,over_budget:c.total>u.budget,needs_high_value_confirmation:c.total>2000};
}
const STEPS=['PLACED','ACCEPTED','PREPARING','OUT_FOR_DELIVERY','DELIVERED'];
const status=o=>o.cancelled?'CANCELLED':STEPS[Math.min(4,Math.floor((Date.now()-o.at)/60e3))]; // simulator: 1 step per minute
const orderView=o=>({order_id:o.id,status:status(o),total:o.total,items:o.items});
export function place(u,{confirmation_id,confirm_high_value}){
  const p=db.previews[confirmation_id];
  if(!p||p.user!==u.id||p.expires<Date.now())fail('Invalid or expired confirmation id. Run preview_order again.');
  const c=validate(u);
  if(p.hash!==fingerprint(u,c))fail('Cart changed since preview. Run preview_order again.');
  if(c.total>2000&&!confirm_high_value)fail('Order is above ₹2000. Ask the user again, then set confirm_high_value.');
  const o={id:id(),user:u.id,at:Date.now(),...c};
  db.orders[o.id]=o; delete db.previews[confirmation_id]; db.carts[u.id]=[]; save(); return orderView(o);
}
function own(u,order_id){
  const all=Object.values(db.orders).filter(o=>o.user===u.id);
  return (order_id?all.find(o=>o.id===order_id):all.at(-1))||fail('Order not found');
}
export const track=(u,{order_id})=>orderView(own(u,order_id));
export function cancel(u,{order_id}){const o=own(u,order_id);
  if(!['PLACED','ACCEPTED'].includes(status(o)))fail('Too late to cancel');o.cancelled=true;save();return orderView(o)}
