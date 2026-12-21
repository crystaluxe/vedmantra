import test from "node:test";
import assert from "node:assert/strict";
import {captured,credit} from "../src/lib/direct-payment.js";
const order={id:"order_test",customer:5,amount:100};
const payment={id:"pay_test",order_id:order.id,amount:10000,currency:"INR",status:"captured",captured:true};
test("accept only a captured INR payment matching the stored pack and order",()=>{
  assert.ok(captured(order,payment,payment.id));
  for(const changes of [{amount:9999},{currency:"USD"},{order_id:"order_other"},{captured:false},{status:"authorized"},{amount_refunded:100},{id:"pay_other"}])
    assert.equal(captured(order,{...payment,...changes},payment.id),false);
});
test("duplicate payment callback credits the stored amount once",async()=>{
  const entries=[];
  const tx={$executeRaw:async()=>entries.length?0:1,wallet:{update:async value=>entries.push(value)}};
  await credit(tx,order,payment.id);await credit(tx,order,payment.id);
  assert.equal(entries.length,1);assert.equal(entries[0].where.userId,5);assert.equal(entries[0].data.balance.increment,100);
});
