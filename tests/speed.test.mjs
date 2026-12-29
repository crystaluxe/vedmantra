import test from 'node:test';
import assert from 'node:assert/strict';
import {portrait} from '../src/lib/portrait.mjs';
import {attachSignals} from '../signals.cjs';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {io} from 'socket.io-client';

test('thumbnail keeps the Shopify revision and leaves other URLs untouched',()=>{
  const src='https://cdn.shopify.com/s/files/1/face.png?v=345';
  assert.equal(portrait(src),src+'&width=240');
  assert.equal(portrait(src,960),src+'&width=960');
  for(const other of [undefined,'/avatar.webp',src+'&signature=abc','https://cdn.shopify.com.example.org/s/files/a.png'])
    assert.equal(portrait(other),other);
});

test('signals only reach the verified counterpart and contain no draft or message', {timeout:6000}, async t=>{
  const server=createServer();
  const hub=attachSignals(server);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const clients=[];
  t.after(()=>{for(const s of clients)s.disconnect(); hub.close()});
  async function open(id,side){
    const socket=io('http://127.0.0.1:'+server.address().port,{
      path:'/vm-signals',transports:['websocket'],forceNew:true,
      extraHeaders:{Origin:'https://vedmantra.one'}
    });
    clients.push(socket);
    const [key]=await once(socket,'challenge');
    if(id) hub.bind(key,id,side);
    return [socket,key];
  }
  const [a,key]=await open(10,'customer');
  const [b]=await open(10,'staff');
  const [c]=await open(11,'customer');
  const [d]=await open();
  const unexpected=[];
  for(const client of [a,b,c,d]) client.onAny(name=>unexpected.push(name));
  hub.bind(key,11,'customer');
  d.emit('typing');
  const writing=once(a,'typing');
  b.emit('typing','private draft');
  assert.deepEqual(await writing,[]);
  const update=once(b,'refresh');
  hub.changed(10,'staff');
  assert.deepEqual(await update,[]);
  await new Promise(r=>setTimeout(r,80));
  assert.deepEqual(unexpected,['typing','refresh']);
});

test('staff status refresh is scoped to open sessions and removes old subscriptions', {timeout:6000}, async t=>{
  const server=createServer(), hub=attachSignals(server);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const client=io('http://127.0.0.1:'+server.address().port,{
    path:'/vm-signals',transports:['websocket'],forceNew:true,
    extraHeaders:{Origin:'https://vedmantra.one'}
  });
  t.after(()=>{client.disconnect();hub.close()});
  const [key]=await once(client,'challenge');
  const events=[];
  client.on('refresh',(...args)=>events.push(args));
  hub.watch(key,[{id:'10',status:'QUEUED'},{id:'12',status:'ENDED'}]);
  hub.statusChanged(12);
  hub.statusChanged(11);
  const updated=once(client,'refresh');
  hub.statusChanged(10);
  await updated;
  hub.watch(key,[]);
  hub.statusChanged(10);
  await new Promise(r=>setTimeout(r,80));
  assert.deepEqual(events,[[]]);
});
