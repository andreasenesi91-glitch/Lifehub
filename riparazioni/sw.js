const V="rp-75",SH=['./', 'index.html', 'cloud.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// Funziona anche senza Internet: i file dell'app restano in memoria sul dispositivo.
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SH.map(u=>c.add(new Request(u,{cache:"reload"})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url),same=u.origin===location.origin;if(!same&&u.hostname!=="www.gstatic.com")return;
  const fromCache=()=>caches.match(r,{ignoreSearch:same}).then(m=>m||(r.mode==="navigate"?caches.match("index.html").then(x=>x||caches.match("./")):undefined)).then(m=>m||Response.error());
  const net=new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error("lento")),same?5000:8000);fetch(r,same?{cache:"no-cache"}:undefined).then(res=>{clearTimeout(t);ok(res)},er=>{clearTimeout(t);ko(er)})});
  e.respondWith(net.then(res=>{if(res&&res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c)).catch(()=>{})}return res}).catch(()=>fromCache()))});

