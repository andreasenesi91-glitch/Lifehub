const V="lh-60",SHELL=["./","index.html","style.css","casa.css","firebase.js","app.js","extra.js","waste.js","pets.js","info.js","pro.js","attach.js","docs.js","houses.js","events.js","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.origin===location.origin||u.hostname==="www.gstatic.com"){
    e.respondWith(fetch(r,u.origin===location.origin?{cache:"no-cache"}:undefined).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match("index.html"))))}});

self.addEventListener("push",e=>{let j={};try{j=e.data?e.data.json():{}}catch(x){}
  const d=j.data||j.notification||j||{};
  e.waitUntil(self.registration.showNotification(d.title||"Life Hub",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",tag:"lh-daily",renotify:true,data:{url:"./"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{for(const c of l){if("focus" in c)return c.focus()}return self.clients.openWindow("./")}))});
