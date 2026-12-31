import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = [
  "/",
  "/192.png",
  "/512.png",
  "/manifest.webmanifest",
  ...readdirSync("dist/assets").map((x) => "/assets/" + x),
];
const hash = createHash("sha256");
for (const path of assets)
  hash.update(readFileSync("dist" + (path === "/" ? "/index.html" : path)));
writeFileSync(
  "dist/sw.js",
  `
const cacheName='pench-${hash.digest("hex")}'
const assets=${JSON.stringify(assets)}
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pench-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(url.origin===location.origin&&assets.includes(url.pathname)) e.respondWith(caches.open(cacheName).then(c=>c.match(url.pathname)).then(r=>r||fetch(e.request)))
}
`,
);
