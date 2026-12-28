import test from 'node:test';
import assert from 'node:assert/strict';
import {remember,remembered,deskRoute,lifetime} from '../src/lib/desk-session.mjs';
import {restoreCustomer} from '../src/lib/restore-customer.mjs';
test('outer admin proof lasts six months and fails closed after password change or tampering',async()=>{
 const now=Date.now(),proof=await remember('test',now);
 assert.ok(await remembered(proof,'test',now+183*86400000));
 assert.equal(await remembered(proof,'test',now+lifetime*1000),false);
 for(const invalid of [proof+'x',proof.replace(/^\d+/,String(now+1000)),null,'broken'])assert.equal(await remembered(invalid,'test',now),false);
 assert.equal(await remembered(proof,'changed',now),false);
 assert.equal(await remembered(proof,undefined,now),false);
 assert.ok(deskRoute('/admin/api/team'));
 for(const path of ['/api/admin/team','/admin/chats','/admin/api/reply'])assert.equal(deskRoute(path),false);
});
test('customer recovery requires a current Firebase account and restores a missing profile',async()=>{
 let cache='bad',uid=null;
 const storage={setItem:(k,v)=>k==="astro-user"?cache=v:uid=v,getItem:k=>k==="astro-user"?cache:uid,removeItem:k=>k==="astro-user"?cache=null:uid=null};
 const account={uid:'user',phoneNumber:'test',getIdToken:async()=>'test-token'};
 const user={id:5,phone:'test'};
 const request=async(url,opts)=>{
   assert.equal(opts.headers.Authorization,'Bearer test-token');
   assert.equal(opts.method,undefined);
   return Response.json({user});
 };
 assert.equal(await restoreCustomer(account,storage,request,()=>true),'invalid');
 uid=account.uid;
 await restoreCustomer(account,storage,request,()=>true);
 assert.deepEqual(JSON.parse(cache),user);
 await restoreCustomer(null,storage,request,()=>true);
 assert.equal(cache,null);
 uid=account.uid;
 let current=true;
 await restoreCustomer(account,storage,async()=>{current=false;return Response.json({user})},()=>current);
 assert.equal(cache,null);
 assert.equal(await restoreCustomer(account,storage,async()=>new Response(null,{status:401}),()=>true),'invalid');
 await assert.rejects(restoreCustomer(account,storage,async()=>new Response(null,{status:503}),()=>true));
});
