import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replyState,mergeStatus,messageUpdate,deskRequest,temporary} from '../src/lib/inbox.mjs';

test('reply state is determined by the last sender, not by opening the chat',()=>{
 const empty={id:'5',status:'ACTIVE'};
 assert.equal(replyState(empty),'No messages');
 const inbound=mergeStatus(empty,'5','ACTIVE',messageUpdate({messages:[{role:'user',at:50}]}));
 assert.equal(replyState(inbound),'Needs reply');
 const sent=mergeStatus(inbound,'5','ACTIVE',messageUpdate({messages:[{role:'user',at:50},{role:'advisor',at:60}]}));
 assert.equal(replyState(sent),'Replied');
 assert.equal(mergeStatus(sent,'5','ACTIVE',inbound),sent);
 assert.equal(mergeStatus(sent,'6','ENDED'),sent);
 assert.equal(replyState(mergeStatus(sent,'5','ENDED')),'Ended');
 assert.equal(replyState({...sent,status:'QUEUED'}),'Waiting');
 assert.equal(replyState({...sent,status:'RECHARGING'}),'Recharging');
});
const user={getIdToken:async force=>force?'renewed':'original'};
test('recovers a failed read once and never repeats a write',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{
   if(++calls!==2)throw TypeError('Failed to fetch');
   return Response.json({chats:[]});
 });
 assert.deepEqual(await deskRequest('/test',user,'staffList'),{chats:[]});
 assert.equal(calls,2);
 await assert.rejects(deskRequest('/test',user,'staffSend'),/Failed to fetch/);
 assert.equal(calls,3);
});
test('refreshes credentials on 401 and stops on a role denial',async t=>{
 const tokens=[];
 t.mock.method(globalThis,'fetch',async(_,options)=>{
   tokens.push(options.headers['x-team-token']);
   return Response.json({error:'Denied'},{status:tokens.length===1?401:403});
 });
 await assert.rejects(deskRequest('/test',user,'staffRead'),e=>!temporary(e)&&e.status===403);
 assert.deepEqual(tokens,['original','renewed']);
});
