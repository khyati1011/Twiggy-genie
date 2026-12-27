import express from 'express';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import * as c from './core.js';
import {mcpFor} from './tools.js';
import {chat} from './agent.js';
const app=express();app.use(express.json({limit:'100kb'}));app.use(express.static('public'));
const h=fn=>async(req,res)=>{try{res.json(await fn(req))}catch(e){res.status(e instanceof c.Rule?400:500).json({error:e instanceof c.Rule?e.message:'Server error'})}};
const auth=(req,res,next)=>{req.token=(req.headers.authorization||'').replace(/^Bearer /,'');
  req.user=c.userFor(req.token);req.user?next():res.status(401).json({error:'Unauthorized'})};
app.post('/api/eval/token',h(r=>({token:c.issueToken(c.createUser({diet:r.body.diet,allergens:r.body.allergens,city:r.body.city,budget:r.body.budget}))})));
app.post('/api/signup',h(r=>({token:c.signup(r.body)})));
app.post('/api/login',h(r=>({token:c.login(r.body)})));
app.get('/api/restaurants',auth,h(r=>c.search(r.user,{...r.query,veg:r.query.veg==='true',
  max_price:r.query.max_price&&+r.query.max_price,min_rating:+r.query.min_rating||0,max_eta:+r.query.max_eta||0})));
app.get('/api/restaurants/:id/menu',auth,h(r=>c.menu(r.user,{restaurant_id:r.params.id})));
app.get('/api/cart',auth,h(r=>c.cart(r.user)));
app.post('/api/cart',auth,h(r=>c.addToCart(r.user,{dish_id:String(r.body.dish_id),quantity:Math.max(0,Math.min(50,Math.floor(+r.body.quantity||0)))})));
app.post('/api/orders/preview',auth,h(r=>c.preview(r.user)));
app.post('/api/orders',auth,h(r=>c.place(r.user,r.body)));
app.get('/api/orders/:id',auth,h(r=>c.track(r.user,{order_id:r.params.id})));
app.delete('/api/orders/:id',auth,h(r=>c.cancel(r.user,{order_id:r.params.id})));
app.get('/api/orders/:id/live',auth,(req,res)=>{
  res.setHeader('content-type','text/event-stream');
  let last,timer;
  const tick=()=>{
    try{const {status}=c.track(req.user,{order_id:req.params.id});
      if(status!==last){last=status;res.write(`data: ${status}\n\n`)}
      if(['DELIVERED','CANCELLED'].includes(status)){clearInterval(timer);res.end()}
    }catch{clearInterval(timer);res.end()}
  };
  timer=setInterval(tick,5000);res.on('close',()=>clearInterval(timer));tick();
});
app.post('/mcp',auth,async(req,res)=>{
  const server=mcpFor(req.user),t=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.on('close',()=>{t.close();server.close()});
  await server.connect(t);await t.handleRequest(req,res,req.body);
});
app.all('/mcp',(req,res)=>res.status(405).end());
app.post('/chat',auth,async(req,res)=>{
  res.setHeader('content-type','application/x-ndjson');
  const emit=e=>res.write(JSON.stringify(e)+'\n');
  try{emit({type:'usage',...await chat(req.token,String(req.body.message||'').slice(0,1000),emit)})}
  catch(e){console.error(e);emit({type:'reply',text:'Genie hit an error. Please try again.'})}
  res.end();
});
try{c.signup({email:'demo@twiggy.test',password:'demo1234',diet:'veg',allergens:['peanut'],city:'Bengaluru',budget:500})}catch{}
app.listen(process.env.PORT||3000,()=>console.log('Listening'));
