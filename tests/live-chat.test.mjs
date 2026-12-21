import test from 'node:test';
import assert from 'node:assert/strict';
import {roomResponse} from '../src/lib/live-chat.js';
const messages = [{message:'sample'}];
test('never return closed paid text even on stale input',()=>{
  for(const status of ['ENDED','CLOSED','INACTIVE','COMPLETED','QUEUED','UNKNOWN'])
    assert.deepEqual(roomResponse({liveOnly:true,status,messages}),{discarded:true,messages:[]});
});
test('live messages and previous history remain readable',()=>{
  for(const [liveOnly,status] of [[true,'ACTIVE'],[false,'ENDED'],[null,'ENDED']])
    assert.deepEqual(roomResponse({liveOnly,status,messages}),{discarded:false,messages});
});
import {ownsChat} from '../src/lib/live-chat.js';
test('require a verified owner for reading, billing and ending a room',()=>{
  assert.ok(ownsChat(5,5));
  for(const pair of [[1,2],[undefined,undefined],[0,0],[null,null],[3,"3"]]) assert.equal(ownsChat(...pair),false);
});
import { lowBalance } from '../src/lib/live-chat.js';
import { billingPlan } from '../src/lib/consultation-billing.js';
test("low balance is strictly below 1.2 minutes",()=>{
  assert.equal(lowBalance(29,25),true);
  assert.equal(lowBalance(30,25),false);
  assert.equal(lowBalance(20,17),true);
  assert.equal(lowBalance(21,17),false);
  assert.equal(lowBalance(0,25),false);
});
test("recharging is read only and unbilled for at most five minutes",()=>{
  const chat={status:"RECHARGING",liveOnly:true,rechargeAt:new Date(1000),messages};
  assert.deepEqual(roomResponse(chat).messages,messages);
  const held=billingPlan(chat,29,25,new Date(300999));
  assert.ok(held.result.recharging);
  assert.equal(held.result.deducted,0);
  const expired=billingPlan(chat,129,25,new Date(301000));
  assert.equal(expired.update.status,"ENDED");
  assert.equal(expired.result.deducted,0);
});
