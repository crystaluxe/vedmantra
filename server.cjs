process.env.NODE_ENV ||= "production";
// Keep Next's request handler intact. Only ephemeral signals use the socket path.
const http = require("node:http");
const next = require("next");
const { attachSignals } = require("./signals.cjs");
const port = Number(process.env.PORT || 3000);
const app = next({dev:false, hostname:"0.0.0.0", port});
app.prepare().then(() => {
  const server = http.createServer(app.getRequestHandler());
  globalThis.vedmantraSignals = attachSignals(server);
  server.listen(port, "0.0.0.0", () => console.log("Vedmantra ready on",port));
}).catch(error => {console.error(error); process.exit(1);});
