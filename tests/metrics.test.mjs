import test from 'node:test';
import assert from 'node:assert/strict';
import {metric,receipts,checkoutTracker} from '../src/lib/metrics.js';
test('analytics distinguishes dismissals, failures and newly credited receipts',()=>{
 const keys=new Map(),events=[];
 globalThis.localStorage={getItem:k=>keys.get(k),setItem:(k,v)=>keys.set(k,v)};
 globalThis.window={gtag:(...args)=>events.push(args)};
 const track=checkoutTracker(100);
 track('Pack selected');track('Checkout opened');track('Failed');track('Cancelled');
 checkoutTracker(100)('Cancelled');
 const proof=[{id:'order_123',amount:100,phone:'sensitive'}];
 receipts(proof);receipts(proof);receipts([]);
 metric('chat_conversion',{},'1');metric('chat_conversion',{},'1');
 assert.deepEqual(events.map(e=>e[1]),['begin_checkout','checkout_opened','payment_failed','payment_abandoned','wallet_recharge','purchase','chat_conversion']);
 assert.equal(events[5][2].value,100);
 assert.equal(events[5][2].currency,'INR');
 assert.ok(!JSON.stringify(events).includes('sensitive'));
 delete globalThis.window;delete globalThis.localStorage;
});
