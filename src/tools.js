import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';
import * as c from './core.js';
const S=z.string(),N=z.number(),B=z.boolean();
const Dish=z.object({dish_id:S,name:S,price:N,veg:B,spice:S,eta_min:N});
const Item=z.object({dish_id:S,name:S,quantity:N,price:N,line_total:N});
const Cart={items:z.array(Item),total:N};
const Order={order_id:S,status:S,total:N,items:z.array(Item)};
export const TOOLS={
  search_restaurants:['Search open restaurants. Results already respect diet and allergens.max_price is per dish. min_spice is 1-5; use 4 for spicy. .',
    {query:S.optional(),cuisine:S.optional(),veg:B.optional(),max_price:N.optional(),min_rating:N.optional(),max_eta:N.optional(),min_spice:N.optional()},
    {restaurants:z.array(z.object({restaurant_id:S,name:S,cuisine:S,rating:N,dishes:z.array(Dish)}))},c.search],
  get_menu:['Safe dishes of one restaurant',{restaurant_id:S},{restaurant_id:S,name:S,open:B,dishes:z.array(Dish)},c.menu],
  add_to_cart:['Set the quantity of a dish (absolute). 0 removes it.',{dish_id:S,quantity:N.int().min(0).max(50)},Cart,c.addToCart],
  view_cart:['Show the cart',{},Cart,c.cart],
  preview_order:['Preview the cart and get a confirmation id. Show it to the user and wait for yes.',{},
    {...Cart,confirmation_id:S,expires_in_sec:N,address:S,over_budget:B,needs_high_value_confirmation:B},c.preview],
  place_order:['Place the previewed order, only after the user says yes',{confirmation_id:S,confirm_high_value:B.optional()},Order,c.place],
  track_order:['Order status (latest if no id)',{order_id:S.optional()},Order,c.track],
  cancel_order:['Cancel an order',{order_id:S},Order,c.cancel]};
export function mcpFor(user){
  const s=new McpServer({name:'twiggy',version:'1.0.0'});
  for(const [name,[description,inputSchema,outputSchema,fn]] of Object.entries(TOOLS))
    s.registerTool(name,{description,inputSchema,outputSchema},async args=>{
      try{const r=fn(user,args);return {content:[{type:'text',text:JSON.stringify(r)}],structuredContent:r}}
      catch(e){return {isError:true,content:[{type:'text',text:e instanceof c.Rule?e.message:'Internal error'}]}}
    });
  return s;
}
