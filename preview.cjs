// 本地预览服务器。仅使用 Node.js 内置模块，绑定本机回环地址。
const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs");
const root = __dirname;
const types = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".ttf":"font/ttf",".jpg":"image/jpeg",".png":"image/png",".json":"application/json",".wasm":"application/wasm",".glb":"model/gltf-binary",".txt":"text/plain; charset=utf-8"};
const port = Number(process.argv[2] || 4186);

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, {Allow:"GET, HEAD"}).end(); return;
  }
  let resource;
  try { resource = decodeURIComponent(new URL(request.url,"http://localhost").pathname); }
  catch { response.writeHead(400).end(); return; }
  if (resource === "/") resource = "/index.html";
  const allowed = /^\/(index\.html|site-content\.js|style\.css|(?:assets|scripts)\/[\w./-]+)$/.test(resource);
  if (!allowed || resource.split("/").some(segment=>segment==="." || segment===".." || segment.startsWith("."))) {
    response.writeHead(404).end(); return;
  }
  const file = path.join(root, resource);
  const type = types[path.extname(file)];
  if (!type) { response.writeHead(404).end(); return; }
  fs.stat(file,(error,stat)=>{
    if(error || !stat.isFile()) {response.writeHead(404).end();return;}
    response.writeHead(200, {"Content-Type":type,"Content-Length":stat.size,"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
    if(request.method==="HEAD") {response.end();return;}
    const stream=fs.createReadStream(file);
    stream.on("error",()=>response.destroy());
    stream.pipe(response);
  });
});
server.on("error", error => {
  if(error.code==="EADDRINUSE") console.error("端口已被占用。请在 node preview.cjs 后指定一个空闲端口。");
  else console.error(error.message);
  process.exitCode=1;
});
server.listen(port,"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port+"/"));
