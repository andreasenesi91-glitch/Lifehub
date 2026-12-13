/* Life Hub - casa viva: meteo, stagioni, gatto, posta, suoni, porta che si apre */
(function(){
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
const R=document.documentElement;
const get=(k,d)=>{try{const v=localStorage.getItem("cio_"+k);return v===null?d:v}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem("cio_"+k,v)}catch(e){}};

/* ---------- stagioni, alba e tramonto ---------- */
function season(){
  const d=new Date(),m=d.getMonth(),dd=d.getDate();
  const md=m*100+dd;R.dataset.season=(md>=1121||md<220)?"winter":md<521?"spring":md<823?"summer":"autumn";
  const xm=get("ev","1")!=="0"&&((m===11&&dd>=8)||(m===0&&dd<=6));
  if(xm)R.dataset.xmas="1";else delete R.dataset.xmas;
  const h=d.getHours()+d.getMinutes()/60,mo=m;
  const sr=(typeof SR!=="undefined"?SR:[7.6,7.1,6.4,6.7,6,5.6,5.8,6.3,6.9,7.4,6.8,7.4])[mo],ss=(typeof SS!=="undefined"?SS:[17.1,17.7,18.3,20,20.5,21,21,20.5,19.7,18.8,17,16.7])[mo];
  let ph="";
  if(h>=sr-.5&&h<sr+.7)ph="dawn";else if(h>=ss-.9&&h<ss+.3)ph="dusk";
  if(ph)R.dataset.ph=ph;else delete R.dataset.ph;
}
season();setInterval(season,600000);

/* ---------- interruttori in Impostazioni ---------- */
const DEF={wx:"0",snd:"1",pslot:"8",pwaste:"1",pearly:"1",pturn:"1",pal:"1",pbud:"a",pnx:"1",pau:"1",pri:"1",psl:"1",pmo:"1",ev:"1"};
function applyPrefs(){
  QA(".cvc .tg").forEach(g=>{const k=g.dataset.k,v=get(k,DEF[k]);g.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===v))});
}
applyPrefs();
document.addEventListener("click",e=>{
  const b=e.target.closest(".cvc .tg button");if(!b)return;
  const k=b.closest(".tg").dataset.k;set(k,b.dataset.v);applyPrefs();
  if(k==="ev")season();
  if(k==="wx"){if(b.dataset.v==="1")weather(true);else{delete R.dataset.wx}}
  if(k==="snd"&&b.dataset.v==="1")sfx("plin");
});

/* ---------- meteo vero (Open-Meteo, senza chiavi) ---------- */
function wxMap(c){
  if(c>=95)return"storm";
  if((c>=51&&c<=67)||(c>=80&&c<=82))return"rain";
  if((c>=71&&c<=77)||c===85||c===86)return"snow";
  if(c===45||c===48)return"fog";
  if(c>=2)return"cloud";
  return"clear"}
function setWx(w){if(w&&w!=="clear")R.dataset.wx=w;else delete R.dataset.wx}
async function weather(ask){
  if(get("wx",DEF.wx)!=="1")return;
  try{const c=JSON.parse(get("wxd","null"));if(c&&Date.now()-c.t<1200000){setWx(c.w);return}}catch(e){}
  if(!navigator.geolocation){if(ask)tst("Posizione non disponibile");return}
  navigator.geolocation.getCurrentPosition(async p=>{
    try{
      const u="https://api.open-meteo.com/v1/forecast?latitude="+p.coords.latitude.toFixed(2)+"&longitude="+p.coords.longitude.toFixed(2)+"&current=weather_code&timezone=auto";
      const r=await fetch(u),j=await r.json(),w=wxMap(j.current.weather_code);
      set("wxd",JSON.stringify({t:Date.now(),w}));setWx(w);if(ask)tst("Meteo aggiornato")
    }catch(e){if(ask)tst("Meteo non disponibile ora")}
  },()=>{if(ask){tst("Serve il permesso della posizione");set("wx","0");applyPrefs()}},{maximumAge:1800000,timeout:8000});
}
function tst(m){try{toast(m)}catch(e){}}
weather(false);setInterval(()=>weather(false),1200000);

/* ---------- suoni ---------- */
let AC=null;
function sfx(t){
  if(get("snd",DEF.snd)!=="1")return;
  try{if(navigator.vibrate)navigator.vibrate(t==="door"?[12,30,12]:10)}catch(e){}
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();
    const n=AC.currentTime;
    const tone=(f,t0,d,type,v)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,n+t0);
      g.gain.setValueAtTime(0,n+t0);g.gain.linearRampToValueAtTime(v||.06,n+t0+.01);g.gain.exponentialRampToValueAtTime(.0001,n+t0+d);
      o.connect(g);g.connect(AC.destination);o.start(n+t0);o.stop(n+t0+d+.02)};
    if(t==="tick")tone(880,0,.07,"triangle",.05);
    else if(t==="plin"){tone(660,0,.12,"sine",.06);tone(990,.09,.18,"sine",.05)}
    else if(t==="door"){const kn=(t0)=>{const o=AC.createOscillator(),g=AC.createGain();o.type="sine";o.frequency.setValueAtTime(190,n+t0);o.frequency.exponentialRampToValueAtTime(95,n+t0+.09);g.gain.setValueAtTime(0,n+t0);g.gain.linearRampToValueAtTime(.09,n+t0+.006);g.gain.exponentialRampToValueAtTime(.0001,n+t0+.14);o.connect(g);g.connect(AC.destination);o.start(n+t0);o.stop(n+t0+.16)};kn(0);kn(.13)}
  }catch(e){}
}
window.__sfx=sfx;
document.addEventListener("click",e=>{
  if(e.target.closest("#sp .row"))sfx("tick");
  else if(e.target.closest("#mailbox"))sfx("plin");
},true);
document.addEventListener("submit",e=>{if(e.target.matches("#f-sp,#f-new,#f-ex"))sfx("plin")},true);

/* ---------- la porta si apre quando tocchi un foglietto ---------- */
const hl=Q("#hm-l");
if(hl)hl.addEventListener("click",e=>{
  const r=e.target.closest(".row");if(!r||r.__d)return;
  const d=Q("#door");if(!d||getComputedStyle(d).display==="none")return;
  e.stopImmediatePropagation();e.preventDefault();
  d.classList.add("open");sfx("door");
  setTimeout(()=>{d.classList.remove("open");r.__d=1;r.click();r.__d=0},430);
},true);

/* ---------- cassetta della posta ---------- */
const created=x=>{const n=parseInt(String(x.id||"").slice(0,-4),36);return isFinite(n)?n:0};
let seen=+get("seen",0);if(!seen){seen=Date.now();set("seen",seen)}
function news(){
  try{return[].concat(mem.dl||[],(mem.sp||[]).filter(x=>!x.memo),mem.ex||[]).filter(x=>created(x)>seen).length}catch(e){return 0}}
function mail(){
  const n=news(),m=Q("#mailbox"),b=Q("#mb-n");if(!m)return;
  m.classList.toggle("on",n>0);b.textContent=n>9?"9+":n||""}
document.addEventListener("click",e=>{
  if(!e.target.closest("#mailbox"))return;
  const n=news();tst(n?(n===1?"1 novità dal gruppo":n+" novità dal gruppo"):"Nessuna novità");
  seen=Date.now();set("seen",seen);mail()});
/* le cose che aggiungi tu non contano come novità */
if(typeof save==="function"){const _s=save;save=async function(){const r=await _s.apply(this,arguments);seen=Date.now();set("seen",seen);mail();return r}}

/* ---------- finestre vive ---------- */
function tiles(){
  const t=QA("#s-hm .tile");if(t.length<4)return;
  const n=i=>+(Q("#n"+i).textContent)||0;
  t[0].classList.toggle("hot",n(1)>0);
  t[1].classList.toggle("hot",n(2)>0);
  t[3].classList.toggle("late",n(4)>0);
  
}

/* ---------- salvadanaio nelle spese ---------- */
function jar(){
  const j=Q("#jar");if(!j)return;
  let n=0;try{n=(mem.ex||[]).filter(e=>!e.settle).length}catch(e){}
  const c=Math.min(9,Math.round(Math.min(1,n/24)*8)+(n?1:0));
  let coins="";
  for(let i=0;i<c;i++){const y=76-i*6.2,x=40+((i*7)%5-2)*2.2;
    coins+='<ellipse cx="'+x+'" cy="'+y+'" rx="17" ry="5.5" fill="#E6B84A" stroke="#A9801E" stroke-width="1.2"/><ellipse cx="'+x+'" cy="'+(y-1.4)+'" rx="12" ry="3" fill="#F6D678" opacity=".75"/>'}
  j.innerHTML='<svg viewBox="0 0 80 96" width="64" height="76" aria-hidden="true"><rect x="22" y="6" width="36" height="9" rx="3" fill="#8A5A38"/><path d="M18 17h44v6c6 3 8 9 8 15v42c0 6-5 10-11 10H21c-6 0-11-4-11-10V38c0-6 2-12 8-15z" fill="rgba(210,235,238,.45)" stroke="#7FA9AE" stroke-width="2.4"/>'+coins+'<path d="M17 34v38" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg><span>'+(n?n+(n===1?" spesa registrata":" spese registrate"):"Il salvadanaio è vuoto")+'</span>';
}

/* ---------- saluto per ora e numero civico ---------- */
function greet(){const h=new Date().getHours(),e=Q("#hi-n");if(e)e.dataset.g=(h<5?"Buonanotte":h<13?"Buongiorno":h<18?"Buon pomeriggio":"Buonasera")+", "}
function civico(){}
setInterval(greet,60000);greet();


/* ---------- promemoria: calendario del telefono + avviso all'apertura ---------- */
const pad=n=>String(n).padStart(2,"0");
function icsText(t){return String(t||"").replace(/\\/g,"\\\\").replace(/;/g,"\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n")}
function makeIcs(x,when){
  const d=x.date.replace(/-/g,""),timed=!!x.time,rep={d:"DAILY",w:"WEEKLY","2w":"WEEKLY;INTERVAL=2",m:"MONTHLY","3m":"MONTHLY;INTERVAL=3","6m":"MONTHLY;INTERVAL=6",y:"YEARLY"}[x.rep||(x.type==="ric"?"y":"")];
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Life Hub//IT","CALSCALE:GREGORIAN","BEGIN:VEVENT","UID:"+x.id+"-lh@lifehub","DTSTAMP:"+new Date().toISOString().replace(/[-:]|\.\d+/g,"")];
  if(timed){const t=x.time.replace(":","")+"00";L.push("DTSTART:"+d+"T"+t,"DTEND:"+d+"T"+t)}
  else{const n=new Date(x.date+"T12:00:00");n.setDate(n.getDate()+1);L.push("DTSTART;VALUE=DATE:"+d,"DTEND;VALUE=DATE:"+n.getFullYear()+pad(n.getMonth()+1)+pad(n.getDate()))}
  L.push("SUMMARY:"+icsText(x.title));
  const desc=[x.place?("Luogo: "+x.place):"",x.note||""].filter(Boolean).join("\n");if(desc)L.push("DESCRIPTION:"+icsText(desc));
  if(rep)L.push("RRULE:FREQ="+rep);
  const tr=timed?({0:"-PT1H",1:"-P1D",3:"-P3D"}[when]):({0:"PT9H",1:"-PT15H",3:"-P2DT15H"}[when]);
  L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+icsText(x.title),"TRIGGER:"+tr,"END:VALARM","END:VEVENT","END:VCALENDAR");
  return L.join("\r\n");
}
async function sendIcs(x,when){
  const name=(x.title||"promemoria").replace(/[^\w\- ]+/g,"").trim().slice(0,30)||"promemoria";
  const file=new File([makeIcs(x,when)],name+".ics",{type:"text/calendar"});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){if(/iPhone|iPad|iPod/.test(navigator.userAgent)&&typeof toast==="function")toast("Scegli Salva su File, poi tocca il file");await navigator.share({files:[file]});return}}catch(e){if(e&&e.name==="AbortError")return}
  const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  if(typeof toast==="function")toast("Apri il file per aggiungerlo al calendario");
}
function addBell(x){
  const f=Q("#f-new");if(!f||!x||!x.date)return;
  const w=document.createElement("div");w.className="bellrow";
  const sel=document.createElement("select");
  const timed=!!x.time;
  [["0",timed?"1 ora prima":"Il giorno stesso, ore 9"],["1",timed?"Il giorno prima":"Il giorno prima, ore 9"],["3",timed?"3 giorni prima":"3 giorni prima, ore 9"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;sel.append(o)});
  sel.value="1";
  const b=document.createElement("button");b.type="button";b.className="btn f";b.textContent="🔔 Avvisami nel calendario · PRO";
  b.onclick=()=>sendIcs(x,+sel.value);
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
  w.append(sel,b);
  if(ios){const n=document.createElement("small");n.textContent="Su iPhone: scegli Salva su File, poi apri il file e tocca Aggiungi.";n.style.cssText="color:var(--mu);font-size:12px;line-height:1.35";w.append(n)}
  const last=f.querySelector("button.btn.f");f.insertBefore(w,last);
}
if(typeof openForm==="function"){const _of=openForm;openForm=function(k,x){_of.apply(this,arguments);try{addBell(x)}catch(e){}}}

let remDone=false;
function remind(){
  if(remDone||typeof mem==="undefined"||!mem.dl||!mem.dl.length)return;
  const t=new Date(),key=t.getFullYear()+"-"+pad(t.getMonth()+1)+"-"+pad(t.getDate());
  if(get("ra","")===key){remDone=true;return}
  const act=mem.dl.filter(x=>!x.done&&x.date&&(x.type==="scad"||x.type==="app"||x.type==="ric"||!x.type));
  const late=[],td=[],tm=[];
  act.forEach(x=>{const n=dnum(x);if(n===null)return;if(n<0)late.push(x);else if(n===0)td.push(x);else if(n===1)tm.push(x)});
  remDone=true;
  if(!late.length&&!td.length&&!tm.length)return;
  set("ra",key);
  const part=(l,a,e)=>a.length?e+" "+l+": "+a.slice(0,3).map(x=>x.title).join(", ")+(a.length>3?" +"+(a.length-3):""):"";
  const txt=[part("In ritardo",late,"⚠️"),part("Oggi",td,"📌"),part("Domani",tm,"🗓️")].filter(Boolean).join("\n");
  const el=document.createElement("div");el.id="ra";el.textContent=txt;
  const c=document.createElement("b");c.textContent="✕";el.prepend(c);
  el.onclick=()=>el.remove();document.body.append(el);setTimeout(()=>el.remove(),12000);
}


/* ---------- notifiche push ---------- */
window.__pushPrefs=()=>({slot:+get("pslot","8"),waste:get("pwaste","1")==="1",early:get("pearly","1")==="1",turn:get("pturn","1")==="1",al:get("pal","1")==="1",bud:get("pbud","a"),nx:get("pnx","1")==="1",au:get("pau","1")==="1",ri:get("pri","1")==="1",sl:get("psl","1")==="1",mo:get("pmo","1")==="1"});
document.addEventListener("click",e=>{const b=e.target.closest(".cvc .tg button");if(!b)return;
  const k=b.closest(".tg").dataset.k;if(!/^p(slot|waste|early|turn|al|bud|nx|au|ri|sl|mo)$/.test(k))return;
  if(get("push","")==="1"&&window.__push&&window.__push.save)window.__push.save(window.__pushPrefs()).catch(()=>{})});
function pushUI(){
  const b=Q("#pn-b"),t=Q("#pn-s");if(!b)return;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent),standalone=navigator.standalone||matchMedia("(display-mode: standalone)").matches;
  if(!("Notification" in window)||!("serviceWorker" in navigator)||(ios&&!standalone)){b.disabled=true;t.textContent=ios&&!standalone?"Su iPhone apri Life Hub dall'icona sulla Home":"Questo browser non supporta le notifiche";return}
  if(Notification.permission==="denied"){b.disabled=true;t.textContent="Bloccate: abilitale da Impostazioni del telefono";return}
  if(get("push","")==="1"&&Notification.permission==="granted"){b.textContent="Attive ✓";b.disabled=true;t.textContent="Ogni mattina ti ricordo le scadenze";return}
  b.disabled=false;b.textContent="Attiva";t.textContent="Ogni mattina ti ricordo le scadenze";
}
document.addEventListener("click",async e=>{
  const b=e.target.closest("#pn-b");if(!b||b.disabled)return;
  b.disabled=true;b.textContent="…";
  try{await window.__push.enable();set("push","1");if(typeof toast==="function")toast("Notifiche attivate ✓")}
  catch(x){const m=String(x&&x.message||x);if(typeof toast==="function")toast(m==="denied"?"Permesso negato":"Non sono riuscito ad attivarle")}
  pushUI();
});
setTimeout(pushUI,800);

/* ---------- aggancio al render dell'app ---------- */
function all(){tiles();mail();jar();greet();civico();remind();pushUI()}
if(typeof render==="function"){const _r=render;render=function(){const r=_r.apply(this,arguments);try{all()}catch(e){}return r}}
all();
})();
