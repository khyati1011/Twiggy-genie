// Field aliases live here. Check them against the dataset README.
import fs from 'node:fs';
const pick=(o,...k)=>k.map(x=>o[x]).find(v=>v!==undefined&&v!==null);
const yes=v=>[true,1,'true','yes','1','True','Yes'].includes(v);
const SYN={groundnut:'peanut',milk:'dairy',lactose:'dairy',wheat:'gluten'};
export const norm=a=>{let s=String(a).toLowerCase().trim().replace(/[\s_-]+/g,'').replace(/s$/,'');return SYN[s]||s};
const list=v=>v===undefined||v===null?null:(Array.isArray(v)?v:String(v).split(/[,;|]/))
  .map(norm).filter(x=>x&&x!=='none');
const load=f=>{const p=`data/${f}.json`;if(!fs.existsSync(p)){console.warn('MISSING',p);return[]}
  const j=JSON.parse(fs.readFileSync(p));return Array.isArray(j)?j:j[f]||[]};

export const restaurants=new Map(load('restaurants').map(r=>{
  const loc=r.location||r;
  const x={id:String(pick(r,'id','restaurant_id')),name:String(r.name).slice(0,80),
    cuisine:[pick(r,'cuisine','cuisines')||''].flat().join(', '),city:String(pick(r,'city')||loc.city||''),
    rating:Number(r.rating)||0,lat:Number(pick(loc,'lat','latitude')),lng:Number(pick(loc,'lng','lon','longitude')),
    open:pick(r,'is_open','open_now','isOpen','open'),from:pick(r,'opens_at','open_time','opening_time'),
    to:pick(r,'closes_at','close_time','closing_time')};
  return [x.id,x];}));

export const dishes=new Map(load('dishes').map(d=>{
  const diet=String(pick(d,'diet','veg_type','food_type','type')||'').toLowerCase();
  const veg=d.veg!==undefined||d.is_veg!==undefined?yes(pick(d,'veg','is_veg')):['veg','vegetarian','jain','vegan'].includes(diet);
  const allergens=list(pick(d,'allergens','allergen'));
  const x={id:String(pick(d,'id','dish_id')),restaurant_id:String(d.restaurant_id),name:String(d.name).slice(0,80),
    price:Number(d.price),veg,jain:yes(pick(d,'jain','jain_friendly','is_jain'))||diet==='jain',
    egg:/egg/.test(diet)||yes(pick(d,'contains_egg'))||(!!allergens?.includes('egg'))||/\begg\b|omelet/i.test(d.name),
    allergens,spice:String(pick(d,'spice_level','spice')??''),
    prep:Number(pick(d,'prep_time','prep_time_min','prep_minutes','prep_time_mins'))||20};
  return [x.id,x];}));
console.log(`Loaded ${restaurants.size} restaurants, ${dishes.size} dishes, ${[...dishes.values()].filter(d=>!d.allergens).length} with unknown allergens`);
