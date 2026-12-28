import test from "node:test";
import assert from "node:assert/strict";
import {byAvailability,completeOrder,validOrder} from "../src/lib/advisor-order.js";
import {forward} from "../src/lib/team-proxy.js";

const profiles = [
  {id:2,online:false,price:1,rating:5},
  {id:3,online:true,price:10,rating:3},
  {id:1,online:true,price:5,rating:4},
  {id:4,online:false,price:9,rating:2},
];
const ids = rows=>rows.map(p=>p.id);
test("availability leads every sort, before pagination",()=>{
  assert.deepEqual(ids(byAvailability(profiles)),[3,1,2,4]);
  for(const sort of ["price","rating"])assert.deepEqual(ids(byAvailability(profiles,sort)),[1,3,2,4]);
  assert.deepEqual(ids(byAvailability(profiles.map(p=>({...p,online:p.id===4})))),[4,2,3,1]);
  assert.deepEqual(ids(profiles),[2,3,1,4]);
});
test("preserve admin priority with missing and new profiles, reject duplicate IDs",()=>{
  assert.deepEqual(completeOrder(profiles,[4,99,1]),[4,1,2,3]);
  assert.ok(validOrder(profiles,[4,1,2,3]));
  for(const bad of [[4,1,2,2],[1,2,3],[1,2,3,99],null])assert.ok(!validOrder(profiles,bad));
});
test("order updates require a verified admin roster response",async t=>{
 const request=()=>new Request("https://localhost/api/admin/team",{method:"POST",headers:{"Content-Type":"application/json","x-team-token":"test"},body:JSON.stringify({op:"adminOrder",data:{ids:[1,2,3,4]}})});
 const handler=t.mock.fn(()=>({saved:true}));
 const upstream=t.mock.method(globalThis,"fetch",async()=>Response.json({error:"Denied"},{status:403}));
 assert.equal((await forward(request(),true,handler)).status,403);
 assert.equal(handler.mock.callCount(),0);
 upstream.mock.mockImplementation(async()=>Response.json({profiles}));
 assert.equal((await forward(request(),true,handler)).status,200);
 assert.equal(handler.mock.callCount(),1);
 assert.match(upstream.mock.calls[1].arguments[0],/\/adminRoster$/);
});
