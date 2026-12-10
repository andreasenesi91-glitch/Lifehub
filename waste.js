/* Life Hub - raccolta differenziata porta a porta */
(function(){
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
const TY=[
 {id:"umido",n:"Umido",c:"#8B5E3C",e:"🍌"},
 {id:"plastica",n:"Plastica",c:"#F2C230",e:"🧴"},
 {id:"carta",n:"Carta",c:"#3C7DD9",e:"📰"},
 {id:"vetro",n:"Vetro",c:"#3FA46A",e:"🍾"},
 {id:"indiff",n:"Indifferenziato",c:"#6E7480",e:"🗑️"},
 {id:"verde",n:"Verde",c:"#7BB241",e:"🌿"},
 {id:"altro",n:"Altro",c:"#B05FC4",e:"📦"}];
const DAYS=["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"];
const ORDER=[1,2,3,4,5,6,0];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let cfg={r:{},o:""};
try{const j=JSON.parse(localStorage.getItem("cio_waste")||"null");if(j&&j.r)cfg=j}catch(e){}
let db=null,editing=false;
const tn=t=>t.id==="altro"&&cfg.o?cfg.o:t.n;
const tyById=id=>TY.find(t=>t.id===id);

function isoWeek(d){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y)/864e5+1)/7)}
const weekAB=d=>isoWeek(d)%2===1?"A":"B";
function typesOn(d){
  const r=cfg.r[d.getDay()]||{},ab=weekAB(d),out=[];
  TY.forEach(t=>{const s=r[t.id];if(s===1||(s===2&&ab==="A")||(s===3&&ab==="B"))out.push(t)});
  return out}
const anySet=()=>Object.values(cfg.r).some(r=>Object.values(r).some(Boolean));
function nextCol(){
  const now=new Date();
  for(let i=0;i<=14;i++){
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);
    if(i===0&&now.getHours()>=13)continue;
    const t=typesOn(d);if(t.length)return{d,i,t}}
  return null}
const dayLabel=(i,d)=>i===0?"Oggi":i===1?"Domani":DAYS[d.getDay()];

/* --- il bidone fuori casa --- */
function renderBin(){
  const b=Q("#bin");if(!b)return;
  const n=anySet()?nextCol():null;
  const d=Q("#bin-d"),t=Q("#bin-t");
  if(!anySet()){d.textContent="Raccolta";t.textContent="Imposta";b.style.setProperty("--bc","#8C8F98");b.dataset.empty="1";return}
  b.dataset.empty="";
  if(!n){d.textContent="Raccolta";t.textContent="Nessuna a breve";b.style.setProperty("--bc","#8C8F98");return}
  d.textContent=dayLabel(n.i,n.d);
  t.textContent=n.t.map(x=>tn(x)).join(" + ");
  const cs=n.t.map(x=>x.c);
  b.style.setProperty("--bc",cs.length===1?cs[0]:"linear-gradient(90deg,"+cs.map((c,i)=>c+" "+(i*100/cs.length)+"% "+((i+1)*100/cs.length)+"%").join(",")+")");
  b.dataset.n=cs.length}

/* --- settimana --- */
let wk0=null;
function monday(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function renderCal(){
  const wm=Q("#wm-b");if(!wm)return;
  const m0=wk0,td=new Date(),m6=new Date(m0.getFullYear(),m0.getMonth(),m0.getDate()+6);
  const fmt=d=>d.toLocaleDateString("it-IT",{day:"numeric",month:"short"});
  let h='<div class="wh"><button class="ghost" id="wm-p" type="button">‹</button><b>'+esc(fmt(m0)+" – "+fmt(m6))+' · settimana '+weekAB(m0)+'</b><button class="ghost" id="wm-n" type="button">›</button></div><div class="wk">';
  for(let i=0;i<7;i++){
    const dt=new Date(m0.getFullYear(),m0.getMonth(),m0.getDate()+i),ts=typesOn(dt),isT=dt.toDateString()===td.toDateString();
    h+='<div class="wk-r'+(isT?" td":"")+'"><span class="wk-d">'+esc(DAYS[dt.getDay()])+'<small>'+dt.getDate()+'</small></span><span class="wk-t">'+(ts.length?ts.map(t=>'<em style="background:'+t.c+'">'+t.e+" "+esc(tn(t))+'</em>').join(""):'<i>niente</i>')+'</span></div>'}
  h+='</div><button class="btn sec" id="wm-ed" type="button" style="margin-top:12px">Modifica i giorni</button>';
  wm.innerHTML=h;
  Q("#wm-p").onclick=()=>{wk0=new Date(wk0.getFullYear(),wk0.getMonth(),wk0.getDate()-7);renderCal()};
  Q("#wm-n").onclick=()=>{wk0=new Date(wk0.getFullYear(),wk0.getMonth(),wk0.getDate()+7);renderCal()};
  Q("#wm-ed").onclick=()=>{Q("#wm").hidden=true;openEditor()}}
function openEditor(){editing=true;if(typeof go==="function")go("st");if(window.__stOpen)__stOpen("raccolta");if(typeof renderSt==="function")renderSt();renderSet();setTimeout(()=>{const e=Q("#ws");e&&e.scrollIntoView({behavior:"smooth",block:"start"})},80)}
function openCal(){
  if(!anySet()){openEditor();return}
  wk0=monday(new Date());renderCal();Q("#wm").hidden=false}

/* --- impostazioni --- */
function persist(){
  const j=JSON.stringify(cfg);try{localStorage.setItem("cio_waste",j)}catch(e){}
  if(db)db.collection("waste").doc("cfg").set({json:j,ts:Date.now()}).catch(()=>{})}
function renderSet(){
  const c=Q("#ws");if(!c)return;
  if(!editing){
    const n=anySet()?nextCol():null;
    c.innerHTML='<div class="hd"><b>Raccolta differenziata</b><button class="ghost" id="ws-e" type="button" style="font-size:14px;color:var(--ac);font-weight:600">Modifica</button></div><div class="sub" style="margin-top:4px">'+(!anySet()?"Non hai ancora impostato i giorni.":n?"Prossima: "+esc(dayLabel(n.i,n.d).toLowerCase())+", "+esc(n.t.map(tn).join(" + "))+".":"Nessuna raccolta nei prossimi giorni.")+'</div>';
    Q("#ws-e").onclick=()=>{editing=true;renderSet()};return}
  const ab=weekAB(new Date());
  let h='<div class="hd"><b>Raccolta differenziata</b><button class="ghost" id="ws-c" type="button" style="font-size:14px;color:var(--ac);font-weight:600">Chiudi</button></div><div class="sub" style="margin:4px 0 6px">Tocca un tipo: <b>ogni settimana</b> → solo <b>sett. A</b> → solo <b>sett. B</b> → spento. Questa settimana è la <b>'+ab+'</b>.</div>';
  ORDER.forEach(d=>{
    h+='<div class="wr"><span class="wdn">'+DAYS[d]+'</span><div class="wch">';
    TY.forEach(t=>{const s=(cfg.r[d]||{})[t.id]||0;
      h+='<button type="button" class="wt s'+s+'" data-d="'+d+'" data-t="'+t.id+'" style="--c:'+t.c+'">'+t.e+" "+esc(tn(t))+(s===2?'<em>A</em>':s===3?'<em>B</em>':"")+'</button>'});
    h+='</div></div>'});
  h+='<form id="ws-f" style="margin-top:10px"><div class="sub" style="width:100%;margin:0">Nome del tipo "Altro" (es. Ingombranti)</div><input class="h" id="ws-o" maxlength="20" placeholder="Altro" value="'+esc(cfg.o||"")+'" autocomplete="off"><button class="btn">Salva nome</button></form>';
  c.innerHTML=h;
  Q("#ws-c").onclick=()=>{editing=false;renderSet()};
  QA("#ws .wt").forEach(b=>b.onclick=()=>{
    const d=b.dataset.d,t=b.dataset.t;cfg.r[d]=cfg.r[d]||{};
    cfg.r[d][t]=((cfg.r[d][t]||0)+1)%4;if(!cfg.r[d][t])delete cfg.r[d][t];
    persist();renderSet();renderBin()});
  Q("#ws-f").onsubmit=e=>{e.preventDefault();cfg.o=Q("#ws-o").value.trim().slice(0,20);persist();renderSet();renderBin();try{toast("Nome salvato")}catch(x){}}}

/* --- aggancio --- */
function all(){renderBin();renderSet()}
document.addEventListener("click",e=>{
  if(e.target.closest("#bin"))openCal();
  if(e.target.closest("#wm-x")||e.target.id==="wm")Q("#wm").hidden=true});
if(typeof renderSt==="function"){const _r=renderSt;renderSt=function(){const r=_r.apply(this,arguments);try{renderSet()}catch(e){}return r}}
all();
setInterval(renderBin,60000);
if(window.__ready)window.__ready.then(async()=>{
  try{db=window.claude?await claude.use("db"):null}catch(e){}
  if(!db)return;
  db.collection("waste").onSnapshot(s=>{
    const d=s.docs.map(x=>x.data()).find(x=>x&&x.json);
    if(d){try{const j=JSON.parse(d.json);if(j&&j.r){cfg=j;try{localStorage.setItem("cio_waste",d.json)}catch(e){}all()}}catch(e){}}
    else if(anySet())persist()},()=>{})});
})();
