const {Server} = require("socket.io");
const {randomUUID} = require("node:crypto");

// A socket has no room until a successful authenticated HTTP read binds its
// random key. No user ids, messages, tokens, chart data or balances go over it.
function attachSignals(server) {
  const io = new Server(server, {
    path:"/vm-signals", serveClient:false, transports:["websocket"],
    maxHttpBufferSize:1024, connectTimeout:8000,
    allowRequest(req, done) {
      const origin = req.headers.origin;
      done(null, origin === "https://vedmantra.one" || origin === "https://www.vedmantra.one" ||
        (process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)));
    }
  });
  const pending = new Map();
  io.on("connection", socket => {
    const key = randomUUID();
    pending.set(key, socket);
    socket.data.expiry = setTimeout(()=>socket.disconnect(true),15000);
    socket.once("disconnect",()=>{pending.delete(key);clearTimeout(socket.data.expiry);});
    socket.emit("challenge",key);
    let last = 0;
    socket.on("typing",()=>{
      const {room,side,validUntil} = socket.data;
      const now = Date.now();
      if (!room || now >= validUntil || now-last < 900) return;
      last = now;
      io.to(room + (side==="customer"?":staff":":customer")).emit("typing");
    });
  });
  return {
    bind(key, id, side) {
      const socket = pending.get(key);
      if (!socket || socket.data.list || !Number.isSafeInteger(id) || id<1) return;
      const room = "chat:"+id;
      const data = socket.data;
      if (data.room && (data.room!==room || data.side!==side)) return;
      if (!data.room) {
        data.room = room;
        data.side = side;
        socket.join(room+":"+side);
      }
      data.validUntil = Date.now()+15000;
      clearTimeout(data.expiry);
      data.expiry = setTimeout(()=>socket.disconnect(true),15000);
    },
    // Only subscribe to sessions returned by an authenticated staff list.
    watch(key, chats) {
      const socket = pending.get(key);
      if (!socket || socket.data.room) return;
      const next = new Set(chats.filter(c=>c.status!=="ENDED" && /^\d+$/.test(c.id))
        .map(c=>"watch:"+c.id));
      for (const room of socket.data.list || []) if (!next.has(room)) socket.leave(room);
      socket.join([...next]);
      socket.data.list = next;
      clearTimeout(socket.data.expiry);
      socket.data.expiry = setTimeout(()=>socket.disconnect(true),30000);
    },
    statusChanged(id) {
      io.to("watch:"+id).to("chat:"+id+":staff").emit("refresh");
    },
    changed(id, side) {io.to("chat:"+id+":"+side).emit("refresh");},
    close(){io.close();}
  };
}
module.exports = {attachSignals};
