/* Life Hub - foto e allegati (scontrini, bollette) su scadenze e spese */
(function(){
const Q=s=>document.querySelector(s);
const MAX=4,KB=170;
let db=null,idx=[],cache={},pending=[],ctx={kind:"dl",ref:null};
const gen=()=>"f"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const say=t=>{try{toast(t)}catch(e){}};
const refs=id=>id?idx.filter(x=>x.ref===id):[];
// ---- foto: ridimensiona e comprime
function compress(file){return new Promise((ok,ko)=>{
  const im=new Image(),u=URL.createObjectURL(file);
  im.onload=()=>{URL.revokeObjectURL(u);let w=im.width,h=im.height,m=1280;const s=Math.min(1,m/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);
    const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);
    let q=.7,d=c.toDataURL("image/jpeg",q);while(d.length>KB*1370&&q>.3){q-=.1;d=c.toDataURL("image/jpeg",q)}
    if(d.length>900000)ko(new Error("grande"));else ok(d)};
  im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error("img"))};im.src=u})}
async function upload(ref,d){
  const id=gen();
  if(!db){say("Serve essere connessi");return}
  try{await db.collection("files").doc(id).set({id,d});await db.collection("fileidx").doc(id).set({id,ref,ts:Date.now()})}catch(e){say("Foto non salvata")}}
async function load(id){
  if(cache[id])return cache[id];
  if(!db)return"";
  try{const s=await db.collection("files").doc(id).get();if(s.exists){cache[id]=s.data().d;return cache[id]}}catch(e){}return""}
async function remove(id){
  try{await db.collection("fileidx").doc(id).delete();await db.collection("files").doc(id).delete()}catch(e){}delete cache[id]}
// ---- visualizzatore a schermo intero
function view(id,d,pend){
  const o=document.createElement("div");o.className="phv";
  const im=document.createElement("img");im.src=d;
  const x=document.createElement("button");x.type="button";x.className="phx";x.textContent="✕";x.onclick=()=>o.remove();
  const del=document.createElement("button");del.type="button";del.className="phd";del.textContent="Elimina foto";
  del.onclick=async()=>{if(del.dataset.c!=="1"){del.dataset.c="1";del.textContent="Tocca ancora per eliminare";setTimeout(()=>{del.dataset.c="";del.textContent="Elimina foto"},3500);return}
    if(pend)pending=pending.filter(p=>p.id!==id);else await remove(id);o.remove();paint()};
  o.append(im,x,del);document.body.append(o)}
// ---- blocco nel form
function block(){
  const b=document.createElement("div");b.className="att fl wide";return b}
function paint(){document.querySelectorAll(".att").forEach(fill)}
async function fill(b){
  const tk=b.__tk=(b.__tk||0)+1;
  const c=b.dataset.k==="ex"?{kind:"ex",ref:window.__exRef||null}:b.dataset.k==="dc"?{kind:"dc",ref:window.__dcRef||null}:ctx;const LIM=c.kind==="dc"?8:MAX;
  b.textContent="";
  const lab=document.createElement("span");lab.textContent="Foto e allegati ";const pr=document.createElement("em");pr.className="pro";pr.textContent="PRO";lab.append(pr);b.append(lab);
  const row=document.createElement("div");row.className="attr";b.append(row);
  const have=refs(c.ref),pend=pending.filter(p=>p.kind===c.kind);
  const loaded=await Promise.all(have.map(f=>load(f.id)));
  if(b.__tk!==tk)return;
  have.forEach((f,i)=>{const t=document.createElement("button");t.type="button";t.className="att-t";if(loaded[i])t.style.backgroundImage="url("+loaded[i]+")";t.onclick=async()=>view(f.id,await load(f.id),false);row.append(t)});
  for(const p of pend){const t=document.createElement("button");t.type="button";t.className="att-t";t.style.backgroundImage="url("+p.d+")";t.onclick=()=>view(p.id,p.d,true);row.append(t)}
  if(have.length+pend.length<LIM){
    const add=document.createElement("button");add.type="button";add.className="att-a";add.textContent="📷 Aggiungi foto";
    const inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.hidden=true;
    inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;add.disabled=true;add.textContent="Carico…";
      try{const d=await compress(f);if(c.ref)await upload(c.ref,d);else pending.push({id:gen(),kind:c.kind,d})}catch(e){say("Foto non valida")}
      paint()};
    add.onclick=()=>inp.click();b.append(add,inp)}
  else{const n=document.createElement("div");n.className="sub";n.textContent="Massimo "+LIM+" foto";b.append(n)}
}
window.__att={fill,paint,refs,remove,block};
// ---- aggancio alle funzioni dell'app
const w=(n,f)=>{const o=window[n];if(typeof o==="function")window[n]=f(o)};
w("openForm",o=>function(k,x){const r=o.apply(this,arguments);try{
  if(k!=="ric"){pending=pending.filter(p=>p.kind!=="dl");ctx={kind:"dl",ref:x&&x.id||null};
    const f=Q("#f-new"),n=f&&f.querySelector("textarea[name=note]");const b=block();b.dataset.k="dl";
    if(n)n.closest("label").before(b);else f&&f.append(b);fill(b)}}catch(e){}return r});
w("save",o=>function(k,x){
  if((k==="dl"||k==="ex")&&x){const mine=pending.filter(p=>p.kind===k);
    if(mine.length){if(!x.id)x.id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);const id=x.id;pending=pending.filter(p=>p.kind!==k);mine.forEach(p=>upload(id,p.d))}}
  return o.apply(this,arguments)});
w("del",o=>function(k,id){if(k==="dl"||k==="ex")refs(id).forEach(f=>remove(f.id));return o.apply(this,arguments)});
w("meta",o=>function(x){const r=o.apply(this,arguments),n=refs(x&&x.id).length;return n?r+" · 📎 "+n:r});
w("startEdit",o=>function(e){const r=o.apply(this,arguments);window.__exRef=e&&e.id||null;pending=pending.filter(p=>p.kind!=="ex");paint();return r});
w("resetExForm",o=>function(){const r=o.apply(this,arguments);window.__exRef=null;pending=pending.filter(p=>p.kind!=="ex");paint();return r});
w("render",o=>function(){const r=o.apply(this,arguments);try{if(Q("#fm")&&!Q("#fm").hidden)paint()}catch(e){}return r});
// blocco fisso nel form spese
(function(){const f=Q("#f-ex"),s=Q("#ex-sub");if(!f||!s)return;const b=block();b.dataset.k="ex";f.insertBefore(b,s);fill(b)})();
if(window.__ready)window.__ready.then(async()=>{
  try{db=window.claude?await claude.use("db"):null}catch(e){}
  if(!db)return;
  db.collection("fileidx").onSnapshot(s=>{idx=s.docs.map(x=>x.data()).filter(x=>x&&x.id);paint();try{render()}catch(e){}},()=>{})});
})();
