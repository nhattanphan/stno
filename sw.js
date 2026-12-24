/* Offline copy of the hub. The network always comes first, so a new version is used at the next opening; the copy is used only when the
   network does not answer. Data files are stored as they are on the server: encrypted. Versioned libraries are taken from the copy. */
const PAGE="hub-page-1",BIN="hub-bin-1",LIB="hub-lib-1",MAX=90;
const LIBS=/^https:\/\/(cdn\.jsdelivr\.net\/npm\/|cdnjs\.cloudflare\.com\/ajax\/libs\/|www\.gstatic\.com\/firebasejs\/|fonts\.gstatic\.com\/)/;
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("hub-")&&![PAGE,BIN,LIB].includes(k))await caches.delete(k);await self.clients.claim()})()));
async function trim(c){const k=await c.keys();for(let i=0;i<k.length-MAX;i++)await c.delete(k[i])}
async function lib(url){const c=await caches.open(LIB),h=await c.match(url);if(h)return h;const r=await fetch(url,{mode:"cors",credentials:"omit"});if(r.ok)c.put(url,r.clone());return r}
async function page(req,url){const bin=/\.bin$/.test(url.pathname),nav=req.mode==="navigate",key=nav?url.origin+url.pathname:req.url,c=await caches.open(bin?BIN:PAGE);
  try{const r=await fetch(req);if(r.status===200){const k=r.clone();c.put(key,k).then(()=>bin&&trim(c)).catch(()=>{})}return r}
  catch(e){const h=await c.match(key);if(h)return h;throw e}}
self.addEventListener("fetch",e=>{const q=e.request;if(q.method!=="GET"||q.headers.has("range"))return;const u=new URL(q.url);
  if(u.origin===location.origin){if(/setup\.k\.json$/.test(u.pathname))return;e.respondWith(page(q,u));return}
  if(LIBS.test(q.url)){e.respondWith(lib(q.url).catch(()=>fetch(q)));return}
  if(u.hostname==="fonts.googleapis.com")e.respondWith((async()=>{const c=await caches.open(LIB);try{const r=await fetch(q.url,{mode:"cors",credentials:"omit"});if(r.ok)c.put(q.url,r.clone());return r}catch(x){const h=await c.match(q.url);if(h)return h;throw x}})())});
