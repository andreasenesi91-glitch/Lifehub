/* Life Hub - animali (cane / gatto) con avatar personalizzato */
(function(){
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const FUR=[["Crema","#E6C79C"],["Marrone","#9A6440"],["Nero","#3B3B42"],["Grigio","#9CA3AE"],["Bianco","#F5F2EA"],["Rosso","#D98748"]];
const PAT=["Nessuno","Macchie","Tigrato","Petto bianco"];
const ACC=["Nessuno","Collarino","Fiocco","Sciarpa"];
const VET=[["Vaccino","💉"],["Antiparassitario","🐜"],["Visita veterinario","🩺"],["Microchip","🔖"]];
// Pro: per ora sempre attivo. Per provare la versione gratuita: localStorage cio_pro = "0"
const isPro=()=>{try{return localStorage.getItem("cio_pro")!=="0"}catch(e){return true}};
const lock=()=>{try{toast("Funzione Pro 🐾")}catch(e){}};
let pets=[];try{const j=JSON.parse(localStorage.getItem("cio_pets")||"[]");if(Array.isArray(j))pets=j}catch(e){}
let db=null,editing=null,open=false;
const uid=()=>"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
function mix(a,b,t){const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=p(a),B=p(b);return"#"+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,"0")).join("")}
const dark=c=>mix(c,"#000000",.28),light=c=>mix(c,"#ffffff",.45);

/* ---- avatar ---- */
function avatar(p,size){
  const f=FUR[p.fur||0][1],fd=dark(f),fl=light(f),cat=p.t==="cat",pat=p.pat||0,acc=p.acc||0;
  let s='<svg class="pav" viewBox="0 0 100 100" width="'+size+'" height="'+size+'" xmlns="http://www.w3.org/2000/svg">';
  // coda
  s+=cat?'<path class="tl" d="M72 88c18 2 24-14 14-26" fill="none" stroke="'+f+'" stroke-width="7" stroke-linecap="round"/>':
         '<path class="tl" d="M72 84c14-2 18-14 12-24" fill="none" stroke="'+f+'" stroke-width="8" stroke-linecap="round"/>';
  // corpo
  s+='<ellipse cx="50" cy="75" rx="26" ry="23" fill="'+f+'"/>';
  if(pat===3)s+='<ellipse cx="50" cy="80" rx="13" ry="17" fill="#fff"/>';
  if(pat===2)s+='<g stroke="'+fd+'" stroke-width="3" stroke-linecap="round" fill="none"><path d="M26 70q5 2 8 0M25 80q6 2 10 0M74 70q-5 2-8 0M75 80q-6 2-10 0"/></g>';
  if(pat===1)s+='<ellipse cx="68" cy="76" rx="9" ry="11" fill="'+fd+'"/>';
  s+='<ellipse cx="40" cy="94" rx="8" ry="5" fill="'+(pat===3?"#fff":fl)+'"/><ellipse cx="60" cy="94" rx="8" ry="5" fill="'+(pat===3?"#fff":fl)+'"/>';
  // orecchie
  if(cat||p.ear===0){s+='<path d="M30 30L33 6L50 24Z" fill="'+f+'"/><path d="M70 30L67 6L50 24Z" fill="'+f+'"/><path d="M34 26L35 13L44 23Z" fill="#F2A7B5"/><path d="M66 26L65 13L56 23Z" fill="#F2A7B5"/>'}
  else{s+='<ellipse cx="29" cy="38" rx="8" ry="16" transform="rotate(12 29 38)" fill="'+fd+'"/><ellipse cx="71" cy="38" rx="8" ry="16" transform="rotate(-12 71 38)" fill="'+fd+'"/>'}
  // testa
  s+='<circle cx="50" cy="40" r="22" fill="'+f+'"/>';
  if(pat===1)s+='<ellipse cx="38" cy="36" rx="9" ry="10" fill="'+fd+'"/>';
  if(pat===2)s+='<g stroke="'+fd+'" stroke-width="3" stroke-linecap="round"><path d="M50 20v8M42 22l2 7M58 22l-2 7"/></g>';
  const mz=pat===3?"#fff":fl;
  s+='<ellipse cx="50" cy="50" rx="11" ry="8" fill="'+mz+'"/>';
  // occhi (aperti / chiusi)
  s+='<g class="eo"><circle cx="39" cy="39" r="3.2" fill="#222"/><circle cx="61" cy="39" r="3.2" fill="#222"/><circle cx="40" cy="38" r="1" fill="#fff"/><circle cx="62" cy="38" r="1" fill="#fff"/></g>';
  s+='<g class="ec" fill="none" stroke="#222" stroke-width="2.4" stroke-linecap="round"><path d="M35 40q4 3 8 0M57 40q4 3 8 0"/></g>';
  // naso e bocca
  s+=cat?'<path d="M47 46h6l-3 3.5Z" fill="#E88A9A"/><path d="M50 49.5v3M50 52.5q-4 3-7 0M50 52.5q4 3 7 0" fill="none" stroke="#555" stroke-width="1.6" stroke-linecap="round"/><path d="M30 48l-12-2M30 52l-12 3M70 48l12-2M70 52l12 3" stroke="#888" stroke-width="1" stroke-linecap="round"/>':
         '<ellipse cx="50" cy="46" rx="4.5" ry="3.2" fill="#2A2A2E"/><path d="M50 49v3M50 52q-4 3-8 0M50 52q4 3 8 0" fill="none" stroke="#555" stroke-width="1.8" stroke-linecap="round"/><path class="lg" d="M46 55q4 9 8 0Z" fill="#E88A9A" opacity=".9"/>';
  // accessori
  if(acc===1)s+='<path d="M32 58q18 10 36 0" fill="none" stroke="#D9455A" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="66" r="4" fill="#F2C230" stroke="#C99A1B" stroke-width="1"/>';
  if(acc===2)s+='<g transform="translate(66 22)"><path d="M0 0L-10-7V7Z" fill="#E8628A"/><path d="M0 0L10-7V7Z" fill="#E8628A"/><circle r="3.5" fill="#C94A72"/></g>';
  if(acc===3)s+='<path d="M30 58q20 11 40 0v8q-20 11-40 0Z" fill="#3C7DD9"/><path d="M38 61v8M50 64v8M62 61v8" stroke="#fff" stroke-width="3"/><path d="M60 68l5 20" stroke="#3C7DD9" stroke-width="7" stroke-linecap="round"/>';
  s+='</svg>';return s}

/* ---- giardino ---- */
function renderGarden(){
  const el=Q("#pets");if(!el)return;
  const list=isPro()?pets.filter(p=>p.g!==false).slice(0,3):[];
  el.innerHTML=list.map((p,i)=>'<div class="pt '+p.t+'" data-i="'+p.id+'" style="--d:'+(i*1.3)+'s">'+avatar(p,64)+'<i class="zz">z z</i></div>').join("");
  el.hidden=!list.length}
document.addEventListener("click",e=>{const x=e.target.closest("#pets .pt");if(!x)return;
  const p=pets.find(q=>q.id===x.dataset.i);if(!p)return;
  x.classList.remove("hop");void x.offsetWidth;x.classList.add("hop");
  try{toast(p.n+(p.t==="dog"?" scodinzola 🐕":" fa le fusa 🐈"))}catch(e){}});

/* ---- targhetta in alto a destra ---- */
function renderPlate(){
  const b=Q("#pp");if(!b)return;
  const p=pets[0];
  b.innerHTML=(p?'<span class="ppa">'+avatar(p,30)+'</span>':'<span class="ppa">🐾</span>')+'<b>'+(p?esc(p.n):"Animali")+'</b>';
  b.title=p?p.n:"Animali"}
function openSettings(){
  open=true;editing=null;
  if(typeof go==="function")go("st");if(typeof renderSt==="function")renderSt();renderSet();
  setTimeout(()=>{const e=Q("#pt");e&&e.scrollIntoView({behavior:"smooth",block:"start"})},90)}
document.addEventListener("click",e=>{if(e.target.closest("#pp"))openSettings()});

/* ---- impostazioni ---- */
function age(b){if(!b)return"";const d=new Date(b),n=new Date();let m=(n.getFullYear()-d.getFullYear())*12+n.getMonth()-d.getMonth();if(isNaN(m)||m<0)return"";
  return m<12?m+(m===1?" mese":" mesi"):Math.floor(m/12)+(Math.floor(m/12)===1?" anno":" anni")}
function persist(){
  const j=JSON.stringify(pets);try{localStorage.setItem("cio_pets",j)}catch(e){}
  if(db)db.collection("pets").doc("all").set({json:j,ts:Date.now()}).catch(()=>{});
  renderGarden();renderPlate()}
function pro(txt){return isPro()?"":" 🔒"}
function renderSet(){
  const c=Q("#pt");if(!c)return;
  if(!open){
    c.innerHTML='<div class="hd"><b>Animali</b><button class="ghost" id="pt-e" type="button" style="font-size:14px;color:var(--ac);font-weight:600">'+(pets.length?"Modifica":"Aggiungi")+'</button></div>'+
      (pets.length?'<div class="ptl">'+pets.map(p=>'<div class="pti">'+avatar(p,44)+'<span><b>'+esc(p.n)+'</b><small>'+(p.t==="dog"?"Cane":"Gatto")+(age(p.b)?" · "+age(p.b):"")+'</small></span></div>').join("")+'</div>':'<div class="sub" style="margin-top:4px">Aggiungi il tuo cane o gatto: avatar, scadenze del veterinario e un posto in giardino.</div>');
    Q("#pt-e").onclick=()=>{open=true;editing=null;renderSet()};return}
  if(!editing){
    let h='<div class="hd"><b>Animali</b><button class="ghost" id="pt-c" type="button" style="font-size:14px;color:var(--ac);font-weight:600">Chiudi</button></div><div class="ptl">';
    pets.forEach(p=>{h+='<button type="button" class="pti btn-i" data-i="'+p.id+'">'+avatar(p,44)+'<span><b>'+esc(p.n)+'</b><small>'+(p.t==="dog"?"Cane":"Gatto")+(age(p.b)?" · "+age(p.b):"")+'</small></span><em>›</em></button>'});
    h+='</div>';
    h+='<button class="btn sec" id="pt-n" type="button" style="margin-top:10px">+ Aggiungi animale'+(pets.length>=1&&!isPro()?' 🔒 PRO':'')+'</button>';
    c.innerHTML=h;
    Q("#pt-c").onclick=()=>{open=false;renderSet()};
    QA("#pt .btn-i").forEach(b=>b.onclick=()=>{editing=pets.find(p=>p.id===b.dataset.i);renderSet()});
    Q("#pt-n").onclick=()=>{if(pets.length>=1&&!isPro()){lock();return}editing={id:uid(),t:"dog",n:"",b:"",fur:0,pat:0,ear:1,acc:0,g:true,_new:true};renderSet()};
    return}
  const p=editing;
  let h='<div class="hd"><b>'+(p._new?"Nuovo animale":esc(p.n||"Animale"))+'</b><button class="ghost" id="pt-b" type="button" style="font-size:14px;color:var(--ac);font-weight:600">‹ Indietro</button></div>';
  h+='<div class="pv" id="pt-pv">'+avatar(p,150)+'</div>';
  h+='<div class="pr"><span>Tipo</span><div class="seg" id="pt-t"><button type="button" data-v="dog" class="'+(p.t==="dog"?"on":"")+'">🐕 Cane</button><button type="button" data-v="cat" class="'+(p.t==="cat"?"on":"")+'">🐈 Gatto</button></div></div>';
  h+='<div class="pr"><span>Nome</span><input class="h" id="pt-n2" maxlength="16" placeholder="es. Luna" value="'+esc(p.n)+'" autocomplete="off"></div>';
  h+='<div class="pr"><span>Nato il (facoltativo)</span><input class="h" id="pt-b2" type="date" value="'+esc(p.b||"")+'"></div>';
  h+='<div class="pr"><span>Colore del pelo'+pro()+'</span><div class="sw" id="pt-f">'+FUR.map((f,i)=>'<button type="button" data-v="'+i+'" title="'+f[0]+'" class="'+((p.fur||0)===i?"on":"")+'" style="background:'+f[1]+'">'+(i&&!isPro()?"🔒":"")+'</button>').join("")+'</div></div>';
  h+='<div class="pr"><span>Disegno'+pro()+'</span><div class="chips" id="pt-p">'+PAT.map((n,i)=>'<button type="button" data-v="'+i+'" class="'+((p.pat||0)===i?"on":"")+'">'+n+'</button>').join("")+'</div></div>';
  if(p.t==="dog")h+='<div class="pr"><span>Orecchie'+pro()+'</span><div class="chips" id="pt-e2"><button type="button" data-v="1" class="'+(p.ear===1?"on":"")+'">Pendenti</button><button type="button" data-v="0" class="'+(p.ear===0?"on":"")+'">Dritte</button></div></div>';
  h+='<div class="pr"><span>Accessorio'+pro()+'</span><div class="chips" id="pt-a">'+ACC.map((n,i)=>'<button type="button" data-v="'+i+'" class="'+((p.acc||0)===i?"on":"")+'">'+n+'</button>').join("")+'</div></div>';
  h+='<div class="pr"><span>Fai apparire in giardino'+pro()+'</span><div class="chips" id="pt-g"><button type="button" data-v="1" class="'+(p.g!==false?"on":"")+'">Sì</button><button type="button" data-v="0" class="'+(p.g===false?"on":"")+'">No</button></div></div>';
  if(!p._new)h+='<div class="pr"><span>Scadenze del veterinario</span><div class="chips" id="pt-v">'+VET.map((v,i)=>'<button type="button" data-v="'+i+'">'+v[1]+' '+v[0]+'</button>').join("")+'</div></div>';
  h+='<button class="btn" id="pt-s" type="button" style="margin-top:12px">'+(p._new?"Aggiungi":"Salva")+'</button>';
  if(!p._new)h+='<button class="btn dng" id="pt-d" type="button" style="margin-top:8px">Elimina</button>';
  c.innerHTML=h;
  const prev=()=>{const e=Q("#pt-pv");if(e)e.innerHTML=avatar(p,150)};
  const grp=(id,fn)=>QA("#"+id+" button").forEach(b=>b.onclick=()=>{fn(+b.dataset.v===b.dataset.v*1?+b.dataset.v:b.dataset.v);QA("#"+id+" button").forEach(x=>x.classList.toggle("on",x===b));prev()});
  Q("#pt-b").onclick=()=>{editing=null;renderSet()};
  Q("#pt-t").onclick=e=>{const b=e.target.closest("button");if(!b)return;p.t=b.dataset.v;p.n=Q("#pt-n2").value;p.b=Q("#pt-b2").value;renderSet()};
  Q("#pt-n2").oninput=e=>{p.n=e.target.value};Q("#pt-b2").oninput=e=>{p.b=e.target.value};
  QA("#pt-f button").forEach(b=>b.onclick=()=>{const v=+b.dataset.v;if(v&&!isPro()){lock();return}p.fur=v;QA("#pt-f button").forEach(x=>x.classList.toggle("on",x===b));prev()});
  const gated=(id,key)=>QA("#"+id+" button").forEach(b=>b.onclick=()=>{const v=+b.dataset.v;if(!isPro()&&(key==="g"?v!==1:v!==(key==="ear"?1:0))){lock();return}if(key==="g")p.g=v===1;else p[key]=v;QA("#"+id+" button").forEach(x=>x.classList.toggle("on",x===b));prev()});
  gated("pt-p","pat");gated("pt-a","acc");gated("pt-g","g");if(Q("#pt-e2"))gated("pt-e2","ear");
  QA("#pt-v button").forEach(b=>b.onclick=()=>{
    if(typeof openForm!=="function")return;
    const v=VET[+b.dataset.v],nm=p.n||"animale";
    // salva prima, poi apri il modulo di una normale scadenza già compilato
    openForm("scad");
    const f=Q("#f-new");if(f){const set=(n,x)=>{const e=f.elements[n];if(e)e.value=x};set("title",v[0]+" di "+nm);set("cat","Animali");set("rep",v[0]==="Visita veterinario"?"":"y")}});
  Q("#pt-s").onclick=()=>{
    p.n=Q("#pt-n2").value.trim().slice(0,16);p.b=Q("#pt-b2").value;
    if(!p.n){try{toast("Scrivi il nome")}catch(e){}return}
    delete p._new;const i=pets.findIndex(q=>q.id===p.id);if(i<0)pets.push(p);else pets[i]=p;
    persist();editing=null;renderSet();try{toast("Salvato 🐾")}catch(e){}};
  if(Q("#pt-d"))Q("#pt-d").onclick=()=>{const b=Q("#pt-d");if(!b.dataset.c){b.dataset.c=1;b.textContent="Tocca di nuovo per eliminare";return}
    pets=pets.filter(q=>q.id!==p.id);persist();editing=null;renderSet()}}

if(typeof renderSt==="function"){const _r=renderSt;renderSt=function(){const r=_r.apply(this,arguments);try{renderSet()}catch(e){}return r}}
const _r2=typeof render==="function"?render:null;
if(_r2){render=function(){const r=_r2.apply(this,arguments);try{renderGarden()}catch(e){}return r}}
renderSet();renderGarden();renderPlate();
if(window.__ready)window.__ready.then(async()=>{
  try{db=window.claude?await claude.use("db"):null}catch(e){}
  if(!db)return;
  db.collection("pets").onSnapshot(s=>{
    const d=s.docs.map(x=>x.data()).find(x=>x&&x.json);
    if(d){try{const j=JSON.parse(d.json);if(Array.isArray(j)){pets=j;try{localStorage.setItem("cio_pets",d.json)}catch(e){}renderGarden();renderPlate();if(!editing)renderSet()}}catch(e){}}
    else if(pets.length)persist()},()=>{})});
})();
