/* Gestionale Noleggio Bici - v1 (dati sul telefono, backup JSON) */
(()=>{
{const pc=()=>window.innerWidth>=900&&!!(window.matchMedia&&matchMedia("(pointer:fine)").matches);const t=()=>document.body.classList.toggle("pc",pc());t();window.addEventListener("resize",t)}
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const KEY="bk_data";
let S={biz:"Bike & Scooter Lab",items:[],custs:[],rents:[]};
try{const j=JSON.parse(localStorage.getItem(KEY)||"null");if(j)S=Object.assign(S,j)}catch(e){}
if(!S.v831){delete S.cutoff;S.v831=1}
/* Noleggi → entrate dell'app Conti (da gennaio 2027): quando incassi, oppure in automatico dall'ora d'inizio */
const CONTI_FROM="2027-01-01";
/* In Conti va solo quello che si incassa davvero: un'entrata per ogni pagamento, nel giorno in cui viene preso */
function toConti(){try{if(!S||!S.rents)return;const sent=JSON.parse(localStorage.getItem("bk_ct")||"{}"),q=JSON.parse(localStorage.getItem("ic_inbox")||"[]"),seen={};let ch=0;
  S.rents.forEach(r=>{if(!r||!r.id||r.st==="req"||r.st==="rej"||r.st==="canc")return;const c=S.custs&&S.custs.find(x=>x.id===r.cust),L=r.pays||[];
    L.forEach((p,k)=>{const a=Math.round((+p.a||0)*100)/100,d=String(p.d||"").slice(0,10);if(!(a>0)||!d||d<CONTI_FROM)return;
      const id=r.id+"-"+k,n="Noleggio"+(c&&c.name?" · "+c.name:"")+(p.ac?" · acconto":k?" · saldo":""),sig=a+"|"+d+"|"+n;seen[id]=1;
      if(sent[id]!==sig){q.push({op:"add",id:"bk-"+id,m:{t:"in",a,d,c:"Noleggi",n}});sent[id]=sig;ch=1}})});
  Object.keys(sent).forEach(id=>{if(!seen[id]){q.push({op:"del",id:"bk-"+id});delete sent[id];ch=1}});
  if(ch){localStorage.setItem("ic_inbox",JSON.stringify(q));localStorage.setItem("bk_ct",JSON.stringify(sent))}}catch(e){}}
setInterval(()=>toConti(),60000);setTimeout(()=>toConti(),1500);
const save=()=>{toConti();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Memoria piena: esporta un backup")}try{window.__cloudSave&&window.__cloudSave()}catch(e){}};
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const dtl=d=>ymd(d)+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
const P=s=>new Date(s);
const DOW=["Dom","Lun","Mar","Mer","Gio","Ven","Sab"],MON=["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
const fd=s=>{const d=P(s);return DOW[d.getDay()]+" "+d.getDate()+" "+MON[d.getMonth()]};
const ft=s=>{const d=P(s);return pad(d.getHours())+":"+pad(d.getMinutes())};
const fdt=s=>fd(s)+" · "+ft(s);
const eur=n=>(Math.round(n*100)/100).toLocaleString("it-IT",{minimumFractionDigits:Number.isInteger(Math.round(n*100)/100)?0:2,maximumFractionDigits:2})+" €";
const nowS=()=>dtl(new Date());
const hrs=(a,b)=>(P(b)-P(a))/36e5;
function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2600)}
const item=id=>S.items.find(x=>x.id===id),cust=id=>S.custs.find(x=>x.id===id);
// ---- calcoli ----
const endOf=r=>r.ret||r.end;
const stOf=r=>{if(r.st==="req"||r.st==="rej"||r.st==="canc")return r.st;if(r.ret)return"done";if(P(r.start)>new Date())return"book";return P(r.end)<new Date()?"late":"out"};
const paid=r=>(r.pays||[]).reduce((a,p)=>a+(+p.a||0),0);
const due=r=>Math.max(0,(+r.price||0)-paid(r));
function used(itemId,s,e,skip){let n=0;for(const r of S.rents){if(r.st!=="ok"||r.id===skip)continue;const en=r.ret?r.ret:(P(r.end)<new Date()?nowS():r.end);if(P(r.start)<P(e)&&P(en)>P(s))for(const l of r.lines)if(l.item===itemId)n+=l.q}return n}
const free=(it,s,e,skip)=>Math.max(0,it.qty-(+it.shop||0)-used(it.id,s,e,skip));
const TIERS=[1,2,3,4,5,6,7,14,30];
function norm(it){const R=it.rates=it.rates||{};if(!R.tar){R.tar={};const d=+R.d||0,w=+R.w||0;for(let n=1;n<=7;n++)R.tar[n]=d?(n===7&&w?w:d*n):"";R.tar[14]=+R.f||"";R.tar[30]=+R.m||""}return it}
S.items.forEach(norm);
const retBy=()=>S.retBy||"08:30",tol=()=>S.tol==null||isNaN(+S.tol)?30:+S.tol,pickup=()=>S.pickup||"09:00";
const cutoff=()=>{const [h,m]=retBy().split(":").map(Number),t=Math.min(h*60+m+tol(),1439);return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")};
function clampT(f,v){if(!v)return v;const d=v.slice(0,10),h=v.slice(11,16);if(f==="s"&&h<pickup())return d+"T"+pickup();return v}
const clampN=(f,v)=>{const c=clampT(f,v);if(c!==v)toast("Orario corretto: ritiro non prima delle "+pickup());return c};
const lateWarn=r=>{if(!r.end||!r.start||r.end.slice(11,16)<=cutoff())return"";const b=r.end.slice(0,10)+"T"+cutoff();const ex=b>r.start?calc(r.lines||[],r.start,r.end)-calc(r.lines||[],r.start,b):0;return `<div class="lw">⚠️ Oltre le ${cutoff()} (riconsegna ${retBy()} + ${tol()} min di tolleranza) conta un giorno in più${ex>0?" (+"+eur(ex)+")":""}.</div>`};
const setT=(d,t)=>{const [h,m]=t.split(":").map(Number);d.setHours(h,m,0,0);return d};
// giorni di noleggio: si conta fino all'ora limite del giorno dopo (es. 09:00)
function daysOf(s,e){const a=P(s),b=P(e);const da=new Date(a.getFullYear(),a.getMonth(),a.getDate()),db=new Date(b.getFullYear(),b.getMonth(),b.getDate());
  const diff=Math.round((db-da)/864e5);const [ch,cm]=cutoff().split(":").map(Number);const early=b.getHours()*60+b.getMinutes()<=ch*60+cm;
  return Math.max(1,early&&diff>0?diff:diff+1)}
const _pc=new WeakMap();
function tarOf(it){if(it.kind==="bike"){if(!S.tarBike){const b=S.items.find(x=>x.kind==="bike");S.tarBike=b?Object.assign({},norm(b).rates.tar):{}}return S.tarBike}return norm(it).rates.tar}
function table(it){const T=tarOf(it),key=JSON.stringify(T);let c=_pc.get(it);if(c&&c.key===key)return c.v;
  const N=400,v=new Array(N+1).fill(Infinity);v[0]=0;const base={};TIERS.forEach(n=>{if(+T[n]>0)base[n]=+T[n]});
  for(let n=1;n<=N;n++){let m=base[n]!==undefined?base[n]:Infinity;for(let a=1;a<=n/2;a++){const x=v[a]+v[n-a];if(x<m)m=x}v[n]=m}
  for(let n=N-1;n>=1;n--)if(v[n+1]<v[n])v[n]=v[n+1];
  _pc.set(it,{key,v});return v}
const dayP=(it,n)=>{const v=table(it);if(n<=0)return 0;const x=n<=400?v[n]:v[400]*n/400;return isFinite(x)?x:0};
const priceOf=(it,s,e)=>dayP(it,daysOf(s,e));
const calc=(lines,s,e)=>lines.reduce((a,l)=>{const it=item(l.item);return a+(it?priceOf(it,s,e)*l.q:0)},0);
const sumLines=r=>r.lines.map(l=>{const it=item(l.item);return (l.q>1?l.q+"× ":"")+(it?it.name:"?")}).join(", ");
// ---- UI base ----
let tab="home",rf="out",ccf="",mf="mese";
const main=$("#main");
function setTab(t){tab=t;$$("#nav button").forEach(b=>b.classList.toggle("on",b.dataset.t===t||(b.dataset.t==="more"&&!document.body.classList.contains("pc")&&["bikes","lis","cust","money","cal","mnt"].includes(t))));closeMenu();$("#fab").hidden=t==="money"||t==="req"||t==="lis"||t==="cal"||t==="mnt";render();window.scrollTo(0,0)}
function render(){$("#biz").textContent=S.biz;const d=new Date();$("#dt").textContent=DOW[d.getDay()]+" "+d.getDate()+" "+["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"][d.getMonth()];
  ({cal:rCal,home:rHome,avail:rAvail,rentals:rRent,req:rReq,lis:rLis,bikes:rInv,cust:rCust,money:rMoney,mnt:rMnt})[tab]();const nr=S.rents.filter(r=>r.st==="req"&&firstOf(r)).length,rb=$("#rbd");if(rb){rb.hidden=!nr;rb.textContent=nr}}
function sheet(html,on){rentForm.active=false;const o=$("#ov");$("#sh").innerHTML='<div class="grab"></div>'+html;o.hidden=false;document.body.classList.add("noscroll");$("#sh").scrollTop=0;on&&on($("#sh"))}
let draft=null;try{draft=JSON.parse(localStorage.getItem("bk_draft")||"null")}catch(e){}
function setDraft(d){draft=d;try{d?localStorage.setItem("bk_draft",JSON.stringify(d)):localStorage.removeItem("bk_draft")}catch(e){}}
function closeSheet(){if(rentForm.active&&rentForm.isNew&&rentForm.cur&&!$("#ov").hidden){try{const r=rentForm.cur;r._keep&&r._keep();
    if(r.lines.length||r.cust||r.nn||r.notes||r.dep||r.pa)setDraft({cust:r.cust,nn:r.nn,np:r.np,start:r.start,end:r.end,lines:r.lines,price:r.price,_auto:r._auto,dep:r.dep,notes:r.notes,pa:r.pa})}catch(e){}}
  rentForm.active=false;$("#ov").hidden=true;document.body.classList.remove("noscroll");$("#sh").innerHTML=""}
// trascina verso il basso per chiudere la scheda
(()=>{const sh=$("#sh");let y0=0,dy=0,on=false;
  sh.addEventListener("touchstart",e=>{if(e.touches.length!==1)return;y0=e.touches[0].clientY;dy=0;on=false;sh.style.transition="none"},{passive:true});
  sh.addEventListener("touchmove",e=>{const d=e.touches[0].clientY-y0;
    if(!on){if(d>8&&sh.scrollTop<=0)on=true;else return}
    dy=Math.max(0,d);sh.style.transform="translateY("+dy+"px)";if(e.cancelable)e.preventDefault()},{passive:false});
  const end=()=>{sh.style.transition="transform .2s";if(on&&dy>110){sh.style.transform="translateY(100%)";setTimeout(()=>{closeSheet();sh.style.transition="";sh.style.transform=""},180)}else{sh.style.transform="";setTimeout(()=>sh.style.transition="",220)}on=false;dy=0};
  sh.addEventListener("touchend",end);sh.addEventListener("touchcancel",end)})();
$("#ov").addEventListener("click",e=>{if(e.target.id==="ov")closeSheet()});
// ---- HOME: disponibilità ----
let av={s:null,e:null,sel:{}};
function defAv(){const a=setT(new Date(),pickup());const b=setT(new Date(a),retBy());b.setDate(b.getDate()+1);av.s=dtl(a);av.e=dtl(b)}
function rAvail(){
  if(!av.s)defAv();
  const bikes=S.items.filter(i=>i.kind==="bike"),accs=S.items.filter(i=>i.kind!=="bike");
  const tf=bikes.reduce((a,i)=>a+free(i,av.s,av.e),0),tt=bikes.reduce((a,i)=>a+i.qty-(+i.shop||0),0);
  const bad=av.e<=av.s;
  const reqs=S.rents.filter(r=>r.st==="req");
  const ov=S.rents.filter(r=>r.st==="ok"&&P(r.start)<P(av.e)&&P(endOf(r))>P(av.s)).sort((a,b)=>P(a.start)-P(b.start));
  const occ=bad||!ov.length?"":`<section class="card"><div class="rh"><b>Chi ha le bici in quelle date</b><span class="bd">${ov.length}</span></div>${ov.map(r=>{const c=cust(r.cust);return `<div class="it" data-a="open" data-r="${r.id}"><div><b>${esc(c?c.name:"?")}</b><small>${esc(sumLines(r))}</small></div><small class="rg">${fd(r.start)}<br>→ ${fd(endOf(r))}</small></div>`}).join("")}</section>`;
  const row=i=>{const f=free(i,av.s,av.e),q=av.sel[i.id]||0,max=Math.max(f,q);return `<div class="av ${f?"":"zero"}"><div class="an"><b>${esc(i.name)}</b><small>${f} liber${f===1?"a":"e"} su ${i.qty-(+i.shop||0)}${+i.shop?` · <b class="shp">🔧 ${i.shop} in officina</b>`:""}${priceOf(i,av.s,av.e)?" · <b class=\"pp\">"+eur(priceOf(i,av.s,av.e))+"</b>":""}</small><div class="bar"><i style="width:${(i.qty-(+i.shop||0))?100*f/(i.qty-(+i.shop||0)):0}%"></i></div></div>
    <div class="step"><button data-a="avm" data-i="${i.id}" ${q?"":"disabled"}>−</button><span>${q}</span><button data-a="avp" data-i="${i.id}" ${q>=f?"disabled":""}>＋</button></div></div>`};
  const nsel=Object.values(av.sel).reduce((a,b)=>a+b,0);
  main.innerHTML=`<section class="hero"><h2>Disponibilità per date</h2>
  <div class="dates">${dtF("av-s","Dal",av.s,pickup())}${dtF("av-e","Al",av.e,"07:00")}</div>
  <div class="quick"><button data-a="q" data-v="oggi">Oggi</button><button data-a="q" data-v="dom">Domani</button><button data-a="q" data-v="we">Weekend</button><button data-a="q" data-v="d1">+1 giorno</button></div>
  ${bad?'<p class="err">La data di fine deve essere dopo l\'inizio.</p>':`<div class="res"><div class="big"><b>${tf}</b><span>bici libere<br>su ${tt}</span></div><div class="nd"><b>${daysOf(av.s,av.e)}</b><span>giorn${daysOf(av.s,av.e)===1?"o":"i"} di<br>noleggio</span></div></div>`}
  </section>
  ${bad?"":`<section class="card">${[["bike","Bici"],["acc","Accessori"]].map(([k,n])=>{const g=bikes.filter(i=>(k==="bike")===(i.kind==="bike"));return g.length?`<h3 class="sh">${n}</h3><div class="lst">${g.map(row).join("")}</div>`:""}).join("")||'<p class="em">Nessuna bici in inventario. Vai su Inventario per aggiungerle.</p>'}
  ${accs.length?`<h3>Accessori</h3><div class="lst">${accs.map(row).join("")}</div>`:""}
  ${S.rents.some(r=>r.st==="req")?`<p class="note">${reqs.length} richiest${reqs.length===1?"a":"e"} in attesa non conteggiate.</p>`:""}
  ${nsel?`<p class="tot">Totale stimato: <b>${eur(calc(Object.entries(av.sel).filter(x=>x[1]).map(([k,q])=>({item:k,q})),av.s,av.e))}</b></p>`:""}
  <button class="cta" data-a="avnew">${nsel?"Crea noleggio con la selezione ("+nsel+")":"Crea noleggio per queste date"}</button></section>`}
  ${occ}
`;
  dtOn("av-s",v=>{av.s=clampN("s",v);if(av.e<=av.s)av.e=dayAfter(av.s);av.sel={};rAvail()});
  dtOn("av-e",v=>{av.e=clampN("e",v);av.sel={};rAvail()})}
const fs=x=>{const d=P(x);return DOW[d.getDay()]+" "+d.getDate()+" "+ft(x)};
/* 30 minuti di tolleranza, poi il noleggio risulta in ritardo (ritiro o rientro) */
const TOL=30*6e4,agoT=(s,n)=>{const m=Math.max(0,Math.round(((n||new Date())-new Date(s))/6e4)),h=Math.floor(m/60);return m<60?m+" min":h<24?h+" h"+(m%60?" "+m%60+" min":""):Math.floor(h/24)===1?"1 giorno":Math.floor(h/24)+" giorni"};
const oltre=s=>new Date()-P(s)>TOL;
const rowT=(r,kind)=>{const no=kind==="no",c=cust(r.cust),d=due(r),isDel=kind==="del"||no,t=isDel?r.start:r.end,over=kind==="late"||no;
  return `<div class="tk ${over?"late":""} ${isDel&&r.del?"dn":""}" data-a="open" data-r="${r.id}"><div class="tm"><b>${ft(t)}</b>${over?`<small>${fd(t)}</small>`:""}</div>
  <div class="tb"><b>${esc(c?c.name:"Cliente")}</b>${over?`<small class="due">${no?"non ha ritirato":"non è rientrato"}, in ritardo di ${agoT(t)}</small>`:""}${sumHTML([r])}${d>0?`<small class="due">da incassare ${eur(d)}</small>`:""}${c&&c.phone?`<small>${esc(c.phone)}</small>`:""}</div>
  ${isDel?(r.del?'<span class="ok">✓</span>':`<button class="qa" data-a="deliv" data-r="${r.id}">Consegnata</button>`):`<button class="qa" data-a="ret" data-r="${r.id}">Rientrata</button>`}</div>`};
const rowBoth=r=>{const c=cust(r.cust),d=due(r);
  return `<div class="tk ${r.del?"dn":""}" data-a="open" data-r="${r.id}"><div class="tm"><b>${ft(r.start)}</b><small>→ ${ft(r.end)}</small></div>
  <div class="tb"><b>${esc(c?c.name:"Cliente")}</b>${sumHTML([r],{dates:false})}${d>0?`<small class="due">da incassare ${eur(d)}</small>`:""}${c&&c.phone?`<small>${esc(c.phone)}</small>`:""}</div>
  ${r.del?`<button class="qa" data-a="ret" data-r="${r.id}">Rientrata</button>`:`<button class="qa" data-a="deliv" data-r="${r.id}">Consegnata</button>`}</div>`};
const rowMid=r=>{const c=cust(r.cust),d=due(r);
  return `<div class="tk mid" data-a="open" data-r="${r.id}"><div class="tm"><b>${fd(r.end).split(" ").slice(0,2).join(" ")}</b><small>fino alle ${ft(r.end)}</small></div>
  <div class="tb"><b>${esc(c?c.name:"Cliente")}</b>${sumHTML([r])}${c&&c.phone?`<small>${esc(c.phone)}</small>`:""}</div></div>`};
let hd=0;
// ---- CALENDARIO ----
let calM=0;
const MESI=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
function bikeTot(){return S.items.filter(i=>i.kind==="bike").reduce((a,i)=>a+Math.max(0,(+i.qty||0)-(+i.shop||0)),0)}
function bikesOn(dk){return S.rents.filter(r=>r.st==="ok"&&r.start.slice(0,10)<=dk&&endOf(r).slice(0,10)>=dk).reduce((a,r)=>a+r.lines.reduce((x,l)=>{const it=item(l.item);return x+(it&&it.kind==="bike"?+l.q||0:0)},0),0)}
function rCal(){const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+calM);const y=base.getFullYear(),m=base.getMonth(),first=new Date(y,m,1),n=new Date(y,m+1,0).getDate(),off=(first.getDay()+6)%7,tot=bikeTot(),today=ymd(new Date());
  const reqDays=new Set();S.rents.filter(r=>r.st==="req").forEach(r=>{reqDays.add(r.start.slice(0,10))});
  let cells="";for(let i=0;i<off;i++)cells+='<i class="cd e"></i>';
  for(let d=1;d<=n;d++){const dk=y+"-"+pad(m+1)+"-"+pad(d),u=bikesOn(dk),p=tot?u/tot:0,cl=!u?"":p>=1?"full":p>=.5?"mid":"low",mv=S.rents.filter(r=>r.st==="ok"&&(r.start.slice(0,10)===dk||endOf(r).slice(0,10)===dk)).length;
    cells+=`<button class="cd ${cl} ${dk===today?"today":""}" data-a="cday" data-d="${dk}"><b>${d}</b>${u?`<span>${u}<small>/${tot}</small></span>`:"<span></span>"}${reqDays.has(dk)?'<u></u>':""}<s style="width:${Math.min(100,Math.round(p*100))}%"></s></button>`}
  main.innerHTML=`<div class="calh"><button class="ghost" data-a="cprev">‹</button><b>${MESI[m]} ${y}</b><button class="ghost" data-a="cnext">›</button></div>
  <div class="calw"><span>Lun</span><span>Mar</span><span>Mer</span><span>Gio</span><span>Ven</span><span>Sab</span><span>Dom</span></div><div class="calg">${cells}</div>
  <div class="calk"><span><i class="low"></i>Libero</span><span><i class="mid"></i>Metà occupato</span><span><i class="full"></i>Tutto occupato</span><span><i class="rq"></i>Richiesta</span></div>
  <p class="hint" style="text-align:center">Il numero è quante bici sono fuori quel giorno (su ${tot}). Tocca un giorno per vedere i dettagli.</p>`}
function calDay(dk){const ok=S.rents.filter(r=>r.st==="ok");const both=ok.filter(r=>r.start.slice(0,10)===dk&&endOf(r).slice(0,10)===dk);
  const cons=ok.filter(r=>r.start.slice(0,10)===dk&&!both.includes(r)).sort((a,b)=>P(a.start)-P(b.start)),rien=ok.filter(r=>endOf(r).slice(0,10)===dk&&!both.includes(r)).sort((a,b)=>P(a.end)-P(b.end)),mid=ok.filter(r=>r.start.slice(0,10)<dk&&endOf(r).slice(0,10)>dk);
  const rq=S.rents.filter(r=>r.st==="req"&&r.start.slice(0,10)===dk&&firstOf(r)),tot=bikeTot(),u=bikesOn(dk);
  sheet(`<h2>${fd(dk+"T12:00")}</h2><p class="hint">Bici fuori: <b>${u}</b> su ${tot} · libere: <b>${Math.max(0,tot-u)}</b></p>
  ${rq.length?`<h3 class="hr">Richieste da approvare</h3><div class="lst2">${rq.map(reqRow).join("")}</div>`:""}
  ${cons.length?`<h3 class="hr">Consegne</h3><div class="lst2">${cons.map(r=>rowT(r,"del")).join("")}</div>`:""}
  ${both.length?`<h3 class="hr">Consegna e rientro</h3><div class="lst2">${both.map(rowBoth).join("")}</div>`:""}
  ${mid.length?`<h3 class="hr">In corso</h3><div class="lst2">${mid.map(rowMid).join("")}</div>`:""}
  ${rien.length?`<h3 class="hr">Rientri</h3><div class="lst2">${rien.map(r=>rowT(r,"ret")).join("")}</div>`:""}
  ${cons.length+both.length+mid.length+rien.length+rq.length?"":'<p class="em">Nessun noleggio in questo giorno.</p>'}
  <button class="cta" data-a="cnew" data-d="${dk}">＋ Nuovo noleggio</button><button class="ghost" data-a="close">Chiudi</button>`)}
function rHome(){
  const t0=ymd(new Date()),t1=ymd(new Date(Date.now()+864e5)),nw=new Date();
  const dayK=n=>ymd(new Date(Date.now()+n*864e5)),dayL=n=>n===0?"Oggi":n===1?"Domani":fd(dayK(n)+"T12:00").replace(/ (\w+)$/,"");
  const okAll=S.rents.filter(r=>r.st==="ok"&&!r.ret);
  const cnt=n=>okAll.filter(r=>r.start.slice(0,10)<=dayK(n)&&r.end.slice(0,10)>=dayK(n)).length;
  const dk=dayK(hd),lab=hd===0?"oggi":hd===1?"domani":fd(dk+"T12:00");
  const ok=S.rents.filter(r=>r.st==="ok"&&!r.ret);
  const cons0=ok.filter(r=>r.start.slice(0,10)===t0),rien0=ok.filter(r=>r.end.slice(0,10)===t0);
  const noR=ok.filter(r=>!r.del&&oltre(r.start)).sort((a,b)=>P(a.start)-P(b.start)),late=ok.filter(r=>r.del&&oltre(r.end)).sort((a,b)=>P(a.end)-P(b.end)),fl=new Set(hd===0?[...noR,...late]:[]);
  const both=ok.filter(r=>!fl.has(r)&&r.start.slice(0,10)===dk&&r.end.slice(0,10)===dk).sort((a,b)=>P(a.start)-P(b.start));
  const mid=ok.filter(r=>!fl.has(r)&&r.start.slice(0,10)<dk&&r.end.slice(0,10)>dk).sort((a,b)=>P(a.end)-P(b.end));
  const cons=ok.filter(r=>!fl.has(r)&&r.start.slice(0,10)===dk&&!both.includes(r)).sort((a,b)=>P(a.start)-P(b.start));
  const rien=ok.filter(r=>!fl.has(r)&&r.end.slice(0,10)===dk&&!both.includes(r)).sort((a,b)=>P(a.end)-P(b.end));
  const reqs=S.rents.filter(r=>r.st==="req"&&firstOf(r));
  const nC=ok.filter(r=>r.start.slice(0,10)===t1).length,nR=ok.filter(r=>r.end.slice(0,10)===t1).length;
  const fuori=ok.filter(r=>r.del).reduce((a,r)=>a+r.lines.reduce((x,l)=>{const it=item(l.item);return x+(it&&it.kind==="bike"?l.q:0)},0),0);
  main.innerHTML=`<section class="td"><div class="k"><b>${cons0.length}</b><small>Da consegnare</small></div><div class="k"><b>${rien0.length}</b><small>Rientri oggi</small></div><div class="k ${late.length+noR.length?"warn":""}"><b>${late.length+noR.length}</b><small>In ritardo</small></div><div class="k"><b>${fuori}</b><small>Bici fuori</small></div></section>
  <div class="days7">${[0,1,2,3,4,5,6].map(n=>`<button data-a="hday" data-d="${n}" class="${hd===n?"on":""}"><span>${dayL(n)}</span>${cnt(n)?`<em>${cnt(n)}</em>`:""}</button>`).join("")}</div>
  ${window.__cloud&&!window.__cloud.user()?`<div class="note" data-a="cloud" style="cursor:pointer">☁︎ Tocca qui per accedere: così ricevi le richieste dei clienti con la notifica.</div>`:""}
  ${reqs.length?`<section class="card"><div class="rh"><b>Richieste da approvare</b><span class="bd">${reqs.length}</span></div>${reqs.map(reqRow).join("")}</section>`:""}
  ${noR.length?`<h3 class="hr">⚠ In ritardo, non ancora ritirati</h3><div class="lst2">${noR.map(r=>rowT(r,"no")).join("")}</div>`:""}
  ${late.length?`<h3 class="hr">⚠ In ritardo, non rientrati</h3><div class="lst2">${late.map(r=>rowT(r,"late")).join("")}</div>`:""}
  ${cons.length?`<h3 class="hr">Da consegnare ${lab}</h3><div class="lst2">${cons.map(r=>rowT(r,"del")).join("")}</div>`:""}
  ${both.length?`<h3 class="hr">Consegna e rientro ${lab}</h3><div class="lst2">${both.map(rowBoth).join("")}</div>`:""}
  ${mid.length?`<h3 class="hr">In corso ${lab} <span class="bd">${mid.length}</span></h3><div class="lst2">${mid.map(rowMid).join("")}</div>`:""}
  ${rien.length?`<h3 class="hr">Rientri ${lab}</h3><div class="lst2">${rien.map(r=>rowT(r,"ret")).join("")}</div>`:""}
  ${cons.length+both.length+rien.length+mid.length?"":`<p class="em">Nessun movimento ${lab}.</p>`}`}

const gid=r=>r.grp||r.id;
const grpOf=r=>S.rents.filter(x=>x.st==="req"&&gid(x)===gid(r));
const firstOf=r=>S.rents.find(x=>x.st==="req"&&gid(x)===gid(r))===r;
// disponibilità di una richiesta: ogni riga (tipo di bici, quantità, date) confrontata con le bici libere, tenendo conto anche delle altre righe della stessa richiesta
function verdict(r){const g=grpOf(r),fl=[];g.forEach(x=>x.lines.forEach(l=>fl.push({r:x,l})));
  const rows=fl.map((o,i)=>{const it=item(o.l.item);if(!it)return{name:"?",q:o.l.q,av:0,ok:false,r:o.r};
    let other=0;for(let j=0;j<i;j++){const p=fl[j];if(p.l.item===o.l.item&&P(p.r.start)<P(o.r.end)&&P(p.r.end)>P(o.r.start))other+=p.l.q}
    const av=Math.max(0,free(it,o.r.start,o.r.end)-other);return{name:it.name,q:o.l.q,av,ok:o.l.q<=av,r:o.r,it}});
  return{ok:rows.every(x=>x.ok),rows,total:g.reduce((a,x)=>a+(+x.price||calc(x.lines,x.start,x.end)),0)}}
const dr=r=>fd(r.start)+(r.start.slice(0,10)!==r.end.slice(0,10)?"–"+fd(r.end):"");
/* Riepilogo di un noleggio: prima le bici (quantità, nome, date), sotto gli accessori */
const fdh=x=>fd(x)+" "+String(x).slice(11,16);
function sumHTML(G,o){o=o||{};const B=[],A=[];G.forEach(x=>x.lines.forEach(l=>{const it=item(l.item);(it&&it.kind!=="bike"?A:B).push({q:l.q,n:it?it.name:"?",x})}));
  const per=x=>o.dates===false?"":`<small>${esc(fdh(x.start))} → ${esc(fdh(x.end))}</small>`;
  const row=(e,cl)=>`<div class="sbr ${cl}"><span><b>${e.q}×</b> ${esc(e.n)}</span>${per(e.x)}</div>`;
  const bikeDates=new Set(B.map(e=>e.x.start+e.x.end));
  const ar=e=>`<div class="sbr acc"><span><b>${e.q}×</b> ${esc(e.n)}</span>${o.dates===false||bikeDates.has(e.x.start+e.x.end)&&bikeDates.size===1?"":per(e.x)}</div>`;
  return A.length?`<div class="sb two"><div class="sbB">${B.map(e=>row(e,"bk")).join("")}</div><div class="sbA"><div class="sba">Accessori</div>${A.map(ar).join("")}</div></div>`:`<div class="sb">${B.map(e=>row(e,"bk")).join("")}</div>`}
const grpSum=r=>grpOf(r).map(x=>sumLines(x)+" ("+dr(x)+")").join(" · ");
const reqRow=r=>{const c=cust(r.cust),v=verdict(r);return `<div class="it" data-a="open" data-r="${r.id}"><div><b>${esc(c?c.name:"Cliente")}</b>${sumHTML(grpOf(r))}<small class="${v.ok?"vok":"vno"}">${v.ok?"✓ Hai disponibilità":"✕ Non hai disponibilità"}</small></div><div class="ac"><i class="y" data-a="acc" data-r="${r.id}">✓</i><i class="n" data-a="rej" data-r="${r.id}">✕</i></div></div>`};
function openReq(id){const r=S.rents.find(x=>x.id===id);const c=cust(r.cust),v=verdict(r),g=grpOf(r);
  sheet(`<h2>${esc(c?c.name:"Cliente")} <span class="tag req">Richiesta</span></h2>
  <div class="vb ${v.ok?"vok":"vno"}"><b>${v.ok?"✓ Puoi accettarla":"✕ Non hai disponibilità"}</b><small>${v.ok?"Tutte le bici richieste sono libere nelle date scelte.":"Controlla le righe in rosso qui sotto: potresti rifiutarla o proporre altre date."}</small></div>
  ${v.rows.map(x=>`<div class="kv ${x.ok?"":"bad"}"><span>${x.ok?"✓":"✕"} ${esc(dr(x.r))}</span><b>${x.q}× ${esc(x.name)}<br><small>${x.ok?"libere "+x.av:"libere solo "+x.av}</small></b></div>`).join("")}
  ${c?noteBox(c.name,c.phone):""}<div class="kv"><span>Totale stimato</span><b>${eur(v.total)}</b></div>
  ${g[0].notes?`<div class="kv"><span>Note</span><b>${esc(g[0].notes)}</b></div>`:""}
  ${c&&c.phone?`<div class="row2"><a class="ghost" href="tel:${esc(c.phone)}">📞 Chiama</a><a class="ghost" ${waHref(c.phone)}>💬 WhatsApp</a></div>`:""}
  <div class="acts"><button class="cta" data-a="acc" data-r="${id}">Accetta</button><button class="ghost bad" data-a="rej" data-r="${id}">Rifiuta</button></div><button class="ghost" data-a="close">Chiudi</button>`)}
function quick(v){const a=new Date();let s,e;
  if(v==="oggi"){s=setT(new Date(a),pickup());e=setT(new Date(a),retBy());e.setDate(e.getDate()+1)}
  else if(v==="dom"){s=new Date(a);s.setDate(s.getDate()+1);setT(s,pickup());e=setT(new Date(s),retBy());e.setDate(e.getDate()+1)}
  else if(v==="we"){const d=(6-a.getDay()+7)%7;s=new Date(a);s.setDate(s.getDate()+d);setT(s,pickup());e=setT(new Date(s),retBy());e.setDate(e.getDate()+2)}
  else{s=P(av.s);e=P(av.e);e.setDate(e.getDate()+1)}
  s=P(clampT("s",dtl(s)));
  av.s=dtl(s);av.e=dtl(e);av.sel={};rAvail()}
// ---- NOLEGGI ----
const STL={out:"In corso",late:"In ritardo",book:"Prenotato",done:"Concluso",req:"Richiesta",rej:"Rifiutata",canc:"Annullato"};
function rRent(){
  const F={out:r=>["out","late"].includes(stOf(r)),book:r=>stOf(r)==="book",req:r=>r.st==="req"&&firstOf(r),done:r=>["done","canc","rej"].includes(stOf(r))};
  const cnt=k=>S.rents.filter(F[k]).length;
  const L=S.rents.filter(F[rf]).sort((a,b)=>rf==="done"?P(b.start)-P(a.start):P(a.start)-P(b.start));
  main.innerHTML=`<div class="seg">${[["out","In corso"],["book","Prenotati"],["done","Storico"]].map(([k,n])=>`<button data-a="rf" data-k="${k}" class="${rf===k?"on":""}">${n}${k==="req"&&cnt("req")?` <em class="bd">${cnt("req")}</em>`:""}</button>`).join("")}</div>
  <div class="lst2">${L.map(rentCard).join("")||'<p class="em">Nessun noleggio qui.</p>'}</div>`}
let reqSeg="p";
const grpSumH=G=>G.map(x=>sumLines(x)+" ("+dr(x)+")").join(" · ");
function rReq(){const L=S.rents.filter(r=>r.st==="req"&&firstOf(r)).sort((a,b)=>P(a.created||a.start)-P(b.created||b.start));
  const H=S.rents.filter(r=>["rej"].includes(r.st)&&firstOf2(r)).slice(-5).reverse();
  const lk=window.__cloud&&window.__cloud.link?window.__cloud.link():"";
  const top=`<div class="mbox"><div class="mbt"><b><svg class="mbi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>Modulo per i clienti</b><small>${lk?"Manda il link: il cliente compila la richiesta e ti arriva qui.":"Per avere il link accedi prima al tuo account."}</small></div>${lk?`<div class="mbb"><button class="cta" data-a="awa">Invia su WhatsApp</button><button class="ghost" data-a="acopy">Copia link</button></div>`:`<div class="mbb"><button class="cta" data-a="cloud">Accedi</button></div>`}</div>`;
  const HA=S.rents.filter(x=>(x.rq||x.st==="rej")),HS=HA.filter(x=>HA.find(y=>gid(y)===gid(x))===x).sort((a,b)=>(b.dec||P(b.created||b.start))-(a.dec||P(a.created||a.start)));
  const seg=`<div class="seg" style="margin-bottom:12px"><button data-a="rqs" data-k="p" class="${reqSeg==="p"?"on":""}">In sospeso${L.length?" ("+L.length+")":""}</button><button data-a="rqs" data-k="h" class="${reqSeg==="h"?"on":""}">Storico${HS.length?" ("+HS.length+")":""}</button></div>`;
  if(reqSeg==="h"){main.innerHTML=top+seg+(HS.length?`<p class="hint" style="margin:4px 2px 8px">Le richieste che hai accettato o rifiutato. Da quelle accettate puoi mandare il riepilogo quando vuoi.</p><div class="lst2">${HS.slice(0,80).map(r=>{const c=cust(r.cust),ok=r.st!=="rej",G=HA.filter(x=>gid(x)===gid(r));return `<div class="rc ${ok?"":"rjc"}" data-a="open" data-r="${r.id}"><div class="rt"><b>${esc(c?c.name:"Cliente")}</b><span class="tag ${ok?"acc":"rej"}">${r.st==="canc"?"Annullata":ok?"Accettata":"Rifiutata"}</span></div><div class="rs">${sumHTML(G)}</div>${r.dec?`<div class="rdec">${ok?"Accettata":"Rifiutata"} il ${esc(fd(r.dec))}</div>`:""}${ok&&r.st!=="canc"?`<div class="rp"><b>${eur(G.reduce((a,x)=>a+(+x.price||0),0))}</b><span class="ac2"><i class="y" data-a="sum" data-r="${r.id}">📄 Riepilogo</i><i class="n dl" data-a="rdel" data-r="${r.id}" title="Elimina"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></i></span></div>`:`<div class="rp"><span></span><span class="ac2"><i class="n dl" data-a="rdel" data-r="${r.id}" title="Elimina"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></i></span></div>`}</div>`}).join("")}</div>`:'<p class="em">Nessuna richiesta nello storico.<br><small>Qui trovi le richieste che accetti o rifiuti.</small></p>');return}
  main.innerHTML=top+seg+(L.length?`<p class="hint" style="margin:4px 2px 8px">Tocca una richiesta per vedere se hai disponibilità e accettarla o rifiutarla.</p><div class="lst2">${L.map(r=>{const c=cust(r.cust),v=verdict(r);return `<div class="rc req" data-a="open" data-r="${r.id}"><div class="rt"><b>${esc(c?c.name:"Cliente")}</b><span class="tag req">Nuova</span></div><div class="rs">${sumHTML(grpOf(r))}</div><div class="${v.ok?"vok":"vno"}">${v.ok?"✓ Hai disponibilità":"✕ Non hai disponibilità"}</div><div class="rp"><b>${eur(v.total)}</b><span class="ac2"><i class="y" data-a="acc" data-r="${r.id}">Accetta</i><i class="n" data-a="rej" data-r="${r.id}">Rifiuta</i><i class="n dl" data-a="rdel" data-r="${r.id}" title="Elimina"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></i></span></div></div>`}).join("")}</div>`:'<p class="em">Nessuna richiesta in attesa.<br><small>Quando un cliente compila il modulo, la richiesta arriva qui.</small></p>')}
const firstOf2=r=>S.rents.find(x=>x.st===r.st&&gid(x)===gid(r))===r;
function rentCard(r){const c=cust(r.cust),s=stOf(r),d=due(r);
  return `<div class="rc ${s}" data-a="open" data-r="${r.id}"><div class="rt"><b>${esc(c?c.name:"Cliente")}</b><span class="tag ${s==="out"&&!r.del?"late":s}">${s==="out"&&!r.del?"Non ritirato":STL[s]}</span></div>
  <div class="rs">${sumHTML(r.st==="req"?grpOf(r):[r])}</div>${r.st==="req"?`<div class="${verdict(r).ok?"vok":"vno"}">${verdict(r).ok?"✓ Hai disponibilità":"✕ Non hai disponibilità"}</div>`:""}
  <div class="rp"><b>${eur(+r.price||0)}</b>${r.st==="ok"&&d>0?`<span class="due">da incassare ${eur(d)}</span>`:r.st==="ok"?'<span class="okp">pagato</span>':""}</div></div>`}
window.addEventListener("message",e=>{if(e.origin!==location.origin)return;const d=e.data||{};if(d.go==="bk"&&S.rents.find(x=>x.id===d.id)){try{closeSheet()}catch(x){}setTimeout(()=>{openRent(d.id);const sh=document.querySelector("#sh");if(sh){sh.classList.remove("hlp");void sh.offsetWidth;sh.classList.add("hlp");setTimeout(()=>sh.classList.remove("hlp"),3000)}},60)}});
function openRent(id){const r=S.rents.find(x=>x.id===id);if(!r)return;if(r.st==="req")return openReq(id);const c=cust(r.cust),s=stOf(r),d=due(r);
  const act=[];
  if(r.st==="req"){act.push(`<button class="cta" data-a="acc" data-r="${id}">Accetta</button><button class="ghost bad" data-a="rej" data-r="${id}">Rifiuta</button>`)}
  else if(r.st==="ok"&&!r.ret){if(!r.del&&r.start.slice(0,10)>=ymd(new Date()))act.push(`<button class="cta" data-a="deliv" data-r="${id}">Segna consegnata</button>`);act.push(`<button class="cta" data-a="ret" data-r="${id}">Segna rientro</button>`)}
  if(r.st==="ok")act.push(`<button class="ghost" data-a="sum" data-r="${id}">📄 Invia riepilogo al cliente</button>`);
  if(r.st==="ok"&&r.ret)act.push(`<button class="cta alt" data-a="reopen" data-r="${id}">↩ Riapri: non è ancora rientrata</button>`);
  if(r.st==="ok"&&r.del&&!r.ret)act.push(`<button class="ghost" data-a="undel" data-r="${id}">Annulla la consegna</button>`);
  if(r.st==="ok"&&d>0)act.push(`<button class="cta alt" data-a="pay" data-r="${id}">Incassa ${eur(d)}</button>`);
  sheet(`<h2>${esc(c?c.name:"Cliente")} <span class="tag ${s==="out"&&!r.del?"late":s}">${s==="out"&&!r.del?"Non ritirato":STL[s]}</span></h2>
  ${c?noteBox(c.name,c.phone):""}<div class="kv"><span>Periodo</span><b>${fdt(r.start)}<br>→ ${fdt(endOf(r))}${r.ret?" (rientrato)":""}</b></div>
  <div class="kv kvs"><span>Noleggiato</span>${sumHTML([r],{dates:false})}</div>
  <div class="kv"><span>Prezzo</span><b>${eur(+r.price||0)}</b></div>
  <div class="kv"><span>Incassato</span><b>${eur(paid(r))}${d>0?` <small class="due">(mancano ${eur(d)})</small>`:""}</b></div>
  ${+r.dep?`<div class="kv"><span>Cauzione</span><b>${eur(+r.dep)} ${r.depBack?"· restituita":""}</b></div>`:""}
  ${r.notes?`<div class="kv"><span>Note</span><b>${esc(r.notes)}</b></div>`:""}
  ${c&&c.phone?`<div class="row2"><a class="ghost" href="tel:${esc(c.phone)}">📞 Chiama</a><a class="ghost" ${waHref(c.phone)}>💬 WhatsApp</a></div>`:""}
  <div class="acts">${act.join("")}</div>
  <div class="row2"><button class="ghost" data-a="redit" data-r="${id}">Modifica</button>${r.st==="ok"&&!r.ret?`<button class="ghost bad" data-a="rcanc" data-r="${id}">Annulla</button>`:""}<button class="ghost bad" data-a="rdel" data-r="${id}">${r.st==="req"?"Elimina richiesta":"Elimina"}</button></div>
  <button class="ghost" data-a="close">Chiudi</button>`)}
/* Data e ora: l'ora si sceglie solo a 00 o 30 */
function dtF(id,lab,v,from){const t=String(v||"").slice(11,16),H=[];for(let m=0;m<1440;m+=30){const h=pad(Math.floor(m/60))+":"+pad(m%60);if(h>=from&&h<="22:00")H.push(h)}if(t&&!H.includes(t)){H.push(t);H.sort()}
  return `<div class="dt" data-dt="${id}"><span>${lab}</span><div><input type="date" id="${id}-d" aria-label="${lab}: giorno" value="${String(v||"").slice(0,10)}"><select id="${id}-t" aria-label="${lab}: ora">${H.map(h=>`<option ${h===t?"selected":""}>${h}</option>`).join("")}</select></div></div>`}
const dtV=id=>{const d=$("#"+id+"-d"),t=$("#"+id+"-t");return d&&t&&d.value?d.value+"T"+t.value:""};
const dtOn=(id,f)=>{[id+"-d",id+"-t"].forEach(x=>$("#"+x).onchange=()=>{const v=dtV(id);if(v)f(v)})};
const dayAfter=s=>{const d=setT(P(s),retBy());d.setDate(d.getDate()+1);return dtl(d)};
/* Ricerca clienti: noleggio e, sullo stesso PC, anche riparazioni, ordini e deposito */
const cnz=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim(),ckey=x=>cnz(x).split(" ").sort().join(" ");
const ctel=x=>{const d=String(x||"").replace(/\D/g,"").replace(/^(0039|39)(?=\d{9,10}$)/,"");return d.length>=6?d:""};
function custFind(q){const W=cnz(q).split(" ").filter(Boolean),qt=String(q||"").replace(/\D/g,""),L=[],N=new Set(),T=new Set();
  const add=(n,t,id)=>{n=String(n||"").trim();if(!n)return;const k=ckey(n),p=ctel(t);if(!id&&(N.has(k)||p&&T.has(p)))return;N.add(k);if(p)T.add(p);const R=id?S.rents.filter(r=>r.cust===id&&r.st==="ok"):[];L.push({n,t:String(t||"").trim(),id,k:R.length,l:R.reduce((a,r)=>r.start>a?r.start:a,"")})};
  S.custs.forEach(c=>add(c.name,c.phone,c.id));
  if(!W.length)return L.filter(c=>c.l).sort((a,b)=>b.l.localeCompare(a.l)).slice(0,5);
  try{const R=JSON.parse(localStorage.getItem("rp_data")||"null");if(R){(R.cl||[]).forEach(c=>add([c.nm,c.cg].filter(Boolean).join(" "),c.tel));(R.or||[]).forEach(o=>add(o.c,o.tel));(R.dep||[]).forEach(d=>add(d.n,""));(R.items||[]).forEach(i=>{if(!i.cl)add(i.c,"")})}}catch(e){}
  return L.filter(c=>{const h=cnz(c.n).split(" ");return W.every(w=>h.some(y=>y.startsWith(w)))||qt.length>=3&&c.t.replace(/\D/g,"").includes(qt)}).sort((a,b)=>!!b.id-!!a.id||a.n.localeCompare(b.n,"it")).slice(0,7)}
const dsum=r=>lateWarn(r)+`<p class="dsum">${r.end>r.start?`${daysOf(r.start,r.end)} giorn${daysOf(r.start,r.end)===1?"o":"i"} di noleggio`:"La fine deve essere dopo l'inizio"}</p>`;
/* Nota del cliente: una per persona, valida in tutte le app. Sta nella scheda Riparazioni (no, noT) e in quella Noleggio (notes, noT): vale la piu' recente */
const cnKey=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().split(" ").sort().join(" "),cnTel=x=>{const d=String(x||"").replace(/\D/g,"").replace(/^(0039|39)(?=\d{9,10}$)/,"");return d.length>=6?d:""};
const cnPick=A=>{const T=A.filter(x=>x.t).sort((a,b)=>b.t-a.t);return T.length?String(T[0].v||"").trim():[...new Set(A.map(x=>String(x.v||"").trim()).filter(Boolean))].join("\n")};
function cnFor(name,tel,cl,cu){const k=cnKey(name),t=cnTel(tel),ok=(n,p)=>{const q=cnTel(p);return t&&q?t===q:!!k&&cnKey(n)===k};
  return cnPick([...(cl||[]).filter(c=>ok([c.cg,c.nm].filter(Boolean).join(" "),c.tel)).map(c=>({v:c.no,t:c.noT})),...(cu||[]).filter(c=>ok(c.name,c.phone)).map(c=>({v:c.notes,t:c.noT}))])}
let rpRaw=null,rpCl=[];const custNote=(n,t)=>{try{const w=localStorage.getItem("rp_data")||"{}";if(w!==rpRaw){rpCl=[];rpRaw=w;rpCl=(JSON.parse(w)||{}).cl||[]}}catch(e){}return cnFor(n,t,rpCl,S.custs)};
const cnIco=(n,t)=>{const v=custNote(n,t);return v?` <i class="cni" role="img" aria-label="ha una nota">📝</i>`:""};
/* Nei suggerimenti: tasto grande a parte, apre la nota sotto la riga senza scegliere il cliente */
const cnRow=(b,n,t)=>{const v=custNote(n,t);return v?`<div class="cnr">${b}<button type="button" class="cno" data-cno aria-expanded="false">📝<span>Nota</span></button><div class="cnx" hidden>${esc(v)}</div></div>`:b};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-cno]");if(!b)return;e.preventDefault();const x=b.nextElementSibling;x.hidden=!x.hidden;b.setAttribute("aria-expanded",String(!x.hidden));b.lastChild.textContent=x.hidden?"Nota":"Chiudi"});
const noteBox=(n,t)=>{const v=n&&String(n).trim()?custNote(n,t):"";return v?`<details class="cnote"><summary>📝 <b>Ha una nota</b> · clicca per aprirla</summary>${esc(v)}</details>`:""};
function rentForm(r0){
  const isNew=!r0||!r0.id;const r=Object.assign({id:uid(),cust:"",lines:[],start:av.s||(defAv(),av.s),end:av.e||av.e,price:"",pays:[],dep:"",notes:"",st:"ok",_auto:true},r0||{});
  const fromAv=isNew&&!r0&&Object.values(av.sel).some(x=>x>0);
  if(isNew&&!r0){if(fromAv){setDraft(null);Object.keys(av.sel).forEach(k=>{if(av.sel[k])r.lines.push({item:k,q:av.sel[k]})})}else if(draft){Object.assign(r,draft,{lines:(draft.lines||[]).filter(l=>item(l.item))});if(!rentForm.cur||rentForm.cur.id!==r.id)setTimeout(()=>toast("Ripresa la bozza del noleggio"),300)}}
  if(!isNew&&r._auto===true)r._auto=false;r._st=isNew?1:2;
  const draw=()=>{
    const bikes=S.items;const q=id=>(r.lines.find(l=>l.item===id)||{q:0}).q;
    const auto=calc(r.lines,r.start,r.end);
    const rw=i=>{const f=free(i,r.start,r.end,r.id),n=q(i.id);return `<div class="av ${f?"":"zero"}"><div class="an"><b>${esc(i.name)}</b><small>${f} liber${f===1?"a":"e"} su ${i.qty}${+i.shop?` · <b class="shp">🔧 ${i.shop} in officina</b>`:""}${priceOf(i,r.start,r.end)?" · "+eur(priceOf(i,r.start,r.end))+" cad.":""}</small></div><div class="step"><button data-a="rm" data-i="${i.id}" ${n?"":"disabled"}>−</button><span>${n}</span><button data-a="rp" data-i="${i.id}">＋</button></div></div>`};
    const secs=(L,f)=>[["bike","Bici"],["acc","Accessori"]].map(([k,n])=>{const g=L.filter(i=>(k==="bike")===(i.kind==="bike"));return g.length?`<h3 class="sh">${n}</h3><div class="lst">${g.map(f).join("")}</div>`:""}).join("")||'<p class="em">Aggiungi prima qualcosa in Inventario.</p>';
    if(r.cust&&!cust(r.cust))r.cust="";const rc=r.cust?cust(r.cust):null;
    const html=`<h2>${isNew?"Nuovo noleggio":"Modifica noleggio"}</h2>
    ${r._st===1?`<label class="f"><span>Cliente</span><input id="r-c" type="text" autocomplete="off" placeholder="Scrivi il nome o il telefono…" value="${esc(rc?rc.name:r.nn||"")}"></label><div id="r-sg" class="rsg"></div><div id="r-no"></div>
    <label class="f" id="r-nc" ${rc&&rc.phone?"hidden":""}><span>Telefono</span><input id="r-np" type="tel" autocomplete="off" value="${esc(r.np||"")}"></label>
    <div class="dates">${dtF("r-s","Dal",r.start,pickup())}${dtF("r-e","Al",r.end,"07:00")}</div><div id="r-ds">${dsum(r)}</div>
    <div class="acts"><button class="cta" data-a="rok">OK</button></div><button class="ghost" data-a="rcancel">Annulla</button>`:`
    <div class="rsm"><div><b>${esc((rc?rc.name:r.nn)||"Cliente da scrivere")}</b><small>${fdt(r.start)} → ${fdt(r.end)} · ${daysOf(r.start,r.end)} giorn${daysOf(r.start,r.end)===1?"o":"i"}</small></div><button data-a="rback">Cambia</button></div>${rc?noteBox(rc.name,rc.phone):noteBox(r.nn,r.np)}${lateWarn(r)}
    ${secs(bikes,rw)}
    <label class="f"><span>Prezzo totale € <small>(calcolato: ${eur(auto)} · ${daysOf(r.start,r.end)} giorn${daysOf(r.start,r.end)===1?"o":"i"})</small></span><input id="r-p" type="number" inputmode="decimal" step="0.5" value="${r._auto||r.price===""?auto:r.price}"></label>
    <div class="row2"><label class="f"><span>Incassato ora €</span><input id="r-pa" type="number" inputmode="decimal" step="0.5" value="${esc(r.pa||"")}"></label><label class="f"><span>Cauzione €</span><input id="r-d" type="number" inputmode="decimal" step="0.5" value="${r.dep}"></label></div>
    <label class="f"><span>Note</span><input id="r-n" value="${esc(r.notes)}" placeholder="es. consegna in hotel"></label>
    <div class="acts"><button class="cta" data-a="rsave">${isNew?"Crea noleggio":"Salva"}</button></div><button class="ghost" data-a="rcancel">Annulla</button>`}`;
    sheet(html);rentForm.active=true;
    const keep=()=>{const g=x=>$("#"+x);if(g("r-c")){r.nn=g("r-c").value;r.np=g("r-np").value;r.start=dtV("r-s")||r.start;r.end=dtV("r-e")||r.end}
      if(g("r-p")){r.pa=g("r-pa").value;r.notes=g("r-n").value;r.dep=g("r-d").value;const p=g("r-p").value;if(String(p)!==String(auto))r._auto=false;r.price=p}};
    r._keep=keep;if(r._st!==1)return;
    /* Clienti proposti mentre scrivi */
    let G=[],gi=-1;const gd=()=>{const c=r.cust&&cust(r.cust);$("#r-sg").innerHTML=c?`<p>✓ Cliente registrato${c.phone?" · "+esc(c.phone):""}</p>`:G.length?`<p>${$("#r-c").value.trim()?"Clienti già registrati":"Ultimi clienti"}</p>`+G.map((x,k)=>cnRow(`<button type="button" data-rg="${k}" class="${k===gi?"on":""}"><b>${esc(x.n)}</b><small>${esc(x.t||"senza telefono")}${x.k?` · ${x.k} nolegg${x.k===1?"io":"i"}`:""}</small></button>`,x.n,x.t)).join(""):"";$("#r-no").innerHTML=c?noteBox(c.name,c.phone):noteBox($("#r-c").value,$("#r-np").value)};
    const gs=()=>{gi=-1;G=r.cust?[]:custFind($("#r-c").value);gd()};
    const gp=k=>{const x=G[k];if(!x)return;G=[];if(x.id){r.cust=x.id;r.np=""}else{r.cust="";r.np=x.t||""}r.nn=x.n;$("#r-c").value=x.n;$("#r-np").value=r.np;$("#r-nc").hidden=!!(x.id&&x.t);gd()};
    $("#r-c").onfocus=()=>{if(!G.length)gs()};$("#r-c").oninput=()=>{if(r.cust){r.cust="";$("#r-nc").hidden=false}gs()};
    $("#r-c").onkeydown=e=>{if(!G.length)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();gi=e.key==="ArrowDown"?(gi+1)%G.length:(gi<=0?G.length:gi)-1;gd()}else if(e.key==="Enter"&&gi>=0){e.preventDefault();gp(gi)}};
    $("#r-sg").onclick=e=>{const b=e.target.closest("[data-rg]");if(b)gp(+b.dataset.rg)};gd();
    /* aggiorna senza ridisegnare, cosi' chi scrive la data a mano non perde il campo */
    const up=()=>{$("#r-ds").innerHTML=dsum(r)};
    dtOn("r-s",v=>{if(v.slice(0,4)<"2000")return;const c=clampN("s",v);r.start=c;if(c!==v)$("#r-s-t").value=c.slice(11,16);if(r.end<=r.start){r.end=dayAfter(r.start);$("#r-e-d").value=r.end.slice(0,10);$("#r-e-t").value=r.end.slice(11,16)}up()});dtOn("r-e",v=>{if(v.slice(0,4)<"2000")return;r.end=v;up()});
  };
  rentForm.cur=r;rentForm.draw=()=>{if(r._keep){try{r._keep()}catch(e){}}draw()};rentForm.isNew=isNew;draw()}
function saveRent(){const r=rentForm.cur;r._keep&&r._keep();
  let cid=r.cust;
  const nn=String(r.nn||"").trim(),np=String(r.np||"").trim();if(!cid||!cust(cid)){cid="";if(!nn){toast("Scrivi il nome del cliente");r._st=1;rentForm.draw();$("#r-c").focus();return}}
  if(!r.lines.length){toast("Scegli almeno una bici");return}
  if(r.end<=r.start){toast("La fine deve essere dopo l'inizio");return}
  const prob=r.lines.filter(l=>{const it=item(l.item);return it&&l.q>free(it,r.start,r.end,r.id)}).map(l=>item(l.item).name);
  if(prob.length&&!confirm("Non ci sono abbastanza: "+prob.join(", ")+". Salvo lo stesso?"))return;
  if(cid){const c=cust(cid);if(!c.phone&&np)c.phone=np}
  else{/* stesso telefono, oppure stesso nome senza telefoni diversi: e' lo stesso cliente */
    const t=ctel(np);let c=(t&&S.custs.find(x=>ctel(x.phone)===t))||S.custs.find(x=>ckey(x.name)===ckey(nn)&&(!t||!ctel(x.phone)));
    if(c){if(!c.phone&&np)c.phone=np}else{c={id:uid(),name:nn,phone:np,notes:custNote(nn,np)};if(c.notes)c.noT=Date.now();S.custs.push(c)}cid=c.id}
  const pay=+($("#r-pa").value||0);
  const o={id:r.id,cust:cid,lines:r.lines,start:r.start,end:r.end,ret:r.ret||null,price:+r.price||0,pays:r.pays||[],dep:+r.dep||0,depBack:!!r.depBack,notes:r.notes,st:r.st||"ok",created:r.created||nowS()};
  if(pay>0)o.pays=o.pays.concat([{d:nowS(),a:pay,m:"contanti"}]);
  const i=S.rents.findIndex(x=>x.id===o.id);if(i>=0)S.rents[i]=o;else S.rents.push(o);rentForm.active=false;if(rentForm.isNew)setDraft(null);
  save();closeSheet();toast("Noleggio salvato");av.sel={};render()}
// ---- RIEPILOGO PDF PER IL CLIENTE (nessuna libreria: PDF scritto a mano) ----
const addr=()=>S.addr||"Via Fabio Filzi 113/r, 55049 Viareggio (LU)",tel=()=>S.tel||"331 728 7588";
const MSG0="Ciao {nome}! La tua prenotazione è confermata ✅";
const msgOf=c=>(S.msg||MSG0).replace(/\{nome\}/g,c?c.name.split(" ")[0]:"").replace(/\{biz\}/g,S.biz).replace(/\{ritiro\}/g,pickup()).replace(/\{rientro\}/g,retBy()).replace(/\{tol\}/g,tol());
function mkPdf(o){
  const cv=document.createElement("canvas").getContext("2d"),W=(s,z,b)=>{cv.font=(b?"bold ":"")+z+"px Helvetica, Arial, sans-serif";return cv.measureText(s).width};
  const enc=s=>String(s).replace(/€/g,"\x80").replace(/→/g,"->").replace(/•/g,"\x95").replace(/[^\x00-\xff]/g,"?").replace(/[\\()]/g,m=>"\\"+m);
  const col=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(" ");
  const c=[],Y=y=>(842-y).toFixed(1);
  const rect=(x,y,w,h,k)=>c.push(col(k)+" rg "+x+" "+Y(y+h)+" "+w+" "+h+" re f");
  const line=(x1,y1,x2,y2,k,w)=>c.push((w||.5)+" w "+col(k)+" RG "+x1+" "+Y(y1)+" m "+x2+" "+Y(y2)+" l S");
  const txt=(s,x,y,z,b,k,al)=>{const w=W(s,z,b);const xx=al==="r"?x-w:al==="c"?x-w/2:x;c.push("BT /"+(b?"F2":"F1")+" "+z+" Tf "+col(k||"#17181A")+" rg "+xx.toFixed(1)+" "+Y(y)+" Td ("+enc(s)+") Tj ET")};
  const wrap=(s,z,w,b)=>{const out=[];let cur="";s.split(" ").forEach(t=>{const n=cur?cur+" "+t:t;if(W(n,z,b)>w&&cur){out.push(cur);cur=t}else cur=n});if(cur)out.push(cur);return out};
  const D="#17181A",Yw="#FFC800",G="#777777";
  rect(0,0,595,120,D);rect(0,120,595,6,Yw);
  txt(o.biz.toUpperCase(),45,46,10,1,Yw);txt(o.full?"RIEPILOGO NOLEGGIO":"RIEPILOGO PRENOTAZIONE",45,80,26,1,"#FFFFFF");txt("Grazie per aver scelto noi! Ecco i dettagli del tuo noleggio.",45,102,11,0,"#BBBBBB");
  const bw=(505-28)/3;[["CLIENTE",o.name],["PRENOTAZIONE N°",o.ref],["EMESSA IL",o.date]].forEach((m,i)=>{const x=45+i*(bw+14);rect(x,148,bw,52,"#F4F4F2");txt(m[0],x+12,167,8,0,G);let v=m[1],z=13;while(W(v,z,1)>bw-24&&z>8)z--;txt(v,x+12,187,z,1)});
  rect(45,226,4,14,Yw);txt("IL TUO NOLEGGIO",57,237,10,1);
  const cx=[45,262,300,550];txt("ARTICOLO",cx[0],262,8,0,G);txt("Q.TÀ",cx[1],262,8,0,G);txt("PERIODO",cx[2],262,8,0,G);txt("IMPORTO",cx[3],262,8,0,G,"r");line(45,268,550,268,D,1);
  let y=268;o.rows.forEach(r=>{const h=42;txt(r.name,cx[0],y+20,12,1);txt(r.days+(r.days===1?" giorno":" giorni"),cx[0],y+34,9,0,G);txt(String(r.q),cx[1],y+20,12,0);
    txt("Ritiro "+r.ps,cx[2],y+18,10,0);txt("Rientro "+r.pe,cx[2],y+31,10,0);txt(r.price,cx[3],y+20,12,1,D,"r");y+=h;line(45,y,550,y,"#DDDDDD",.5)});
  y+=14;const tb=[];if(o.paid>0&&!o.full){tb.push(["Totale noleggio",o.totalS],["Già versato","- "+o.paidS])}
  tb.forEach(t=>{txt(t[0],370,y+10,11,0);txt(t[1],550,y+10,11,0,D,"r");y+=18});
  line(370,y+2,550,y+2,D,1);if(o.full){rect(45,y+4,118,36,"#E3F5E8");txt("PAGATO",104,y+28,15,1,"#1B7F3B","c");txt("Totale pagato",370,y+22,11,1);txt(o.totalS,550,y+24,17,1,D,"r");txt("Saldo: 0 €",550,y+38,9.5,0,G,"r");y+=58}else{txt("Da pagare al ritiro",370,y+22,11,1);txt(o.dueS,550,y+24,17,1,D,"r");y+=48}
  const items=[...(o.full?[]:["Ritiro a partire dalle "+o.pk+"."]),"Riconsegna entro le "+o.rb+" dell'ultimo giorno di noleggio.","Ti preghiamo di rispettare l'orario di riconsegna: sono consentiti "+o.tol+" minuti di ritardo (fino alle "+o.co+"), dopodiché verrà applicato un giorno in più di noleggio."];
  const ls=items.map(s=>wrap(s,11,455));const bh=20+22+ls.reduce((a,l)=>a+l.length*15+4,0);
  rect(45,y,505,bh,"#FFF8D6");rect(45,y,5,bh,Yw);txt("ORARI DA RICORDARE",64,y+22,10,1);let yy=y+42;
  ls.forEach(l=>{l.forEach((s,i)=>{if(!i)txt("•",64,yy,11,1,"#B38F00");txt(s,78,yy,11,0);yy+=15});yy+=4});y+=bh+12;
  const lk=wrap("In caso di smarrimento del lucchetto o della chiave il cliente è tenuto a risarcirne il costo: lucchetto robusto 15 €, lucchetto standard 5 €.",11,455),lh=18+22+lk.length*15;
  rect(45,y,505,lh,"#F4F4F2");rect(45,y,5,lh,D);txt("LUCCHETTI",64,y+22,10,1);lk.forEach((s,i)=>txt(s,64,y+42+i*15,11,0));y+=lh+16;
  txt("Ti preghiamo di rispettare la puntualità.",45,y+4,11,1);wrap("Se hai un imprevisto, scrivici su WhatsApp: troveremo insieme una soluzione.",11,505).forEach((s,i)=>txt(s,45,y+20+i*15,11,0));y+=46;
  wrap(o.full?"Documento riepilogativo, non valido ai fini fiscali.":"Porta con te un documento d'identità. Il pagamento avviene al momento del ritiro.",9.5,505).forEach((s,i)=>txt(s,45,y+i*13,9.5,0,"#555555"));
  rect(0,762,595,80,D);rect(0,762,595,4,Yw);txt(o.biz,45,794,12,1,Yw);wrap(o.addr,10,300).forEach((s,i)=>txt(s,45,811+i*13,10,0,"#DDDDDD"));
  txt("WhatsApp",550,794,10,0,"#DDDDDD","r");txt(o.tel,550,811,12,1,Yw,"r");
  const cs=c.join("\n"),objs=["<</Type/Catalog/Pages 2 0 R>>","<</Type/Pages/Kids[3 0 R]/Count 1>>","<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R/F2 6 0 R>>>>>>","<</Length "+cs.length+">>\nstream\n"+cs+"\nendstream","<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>","<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"];
  let out="%PDF-1.4\n",off=[];objs.forEach((s,i)=>{off.push(out.length);out+=(i+1)+" 0 obj\n"+s+"\nendobj\n"});const xr=out.length;
  out+="xref\n0 "+(objs.length+1)+"\n0000000000 65535 f \n"+off.map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<</Size "+(objs.length+1)+"/Root 1 0 R>>\nstartxref\n"+xr+"\n%%EOF";
  const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return u}
const fdd=s=>{const d=P(s);return DOW[d.getDay()]+" "+pad(d.getDate())+"/"+pad(d.getMonth()+1)+" · "+ft(s)};
function sumData(id){const r0=S.rents.find(x=>x.id===id);if(!r0)return null;const rs=S.rents.filter(x=>gid(x)===gid(r0)&&x.st==="ok");const L=rs.length?rs:[r0];const c=cust(r0.cust);
  const rows=[];L.forEach(x=>x.lines.forEach(l=>{const it=item(l.item);if(!it)return;rows.push({name:it.name,q:l.q,ps:fdd(x.start),pe:fdd(x.end),days:daysOf(x.start,x.end),price:eur(priceOf(it,x.start,x.end)*l.q)})}));
  const total=L.reduce((a,x)=>a+(+x.price||calc(x.lines,x.start,x.end)),0),pd=L.reduce((a,x)=>a+paid(x),0);
  return {c,o:{biz:S.biz,addr:addr(),tel:tel(),name:c?c.name:"Cliente",ref:"BSL-"+String(gid(r0)).replace(/[^a-z0-9]/gi,"").slice(-5).toUpperCase(),date:pad(new Date().getDate())+"/"+pad(new Date().getMonth()+1)+"/"+new Date().getFullYear(),rows,paid:pd,totalS:eur(total),paidS:eur(pd),dueS:eur(Math.max(0,total-pd)),full:total>0&&pd>=total,pk:pickup(),rb:retBy(),co:cutoff(),tol:tol()}}}
/* WhatsApp: sul PC apre l'app WhatsApp installata, sul telefono l'app come sempre */
const isPC=()=>document.body.classList.contains("pc");
const waNum=t=>{let n=String(t||"").replace(/[^0-9]/g,"");if(n.startsWith("00"))n=n.slice(2);if(n.length===10&&n[0]==="3")n="39"+n;return n};
const waHref=t=>isPC()?`href="whatsapp://send?phone=${waNum(t)}"`:`href="https://wa.me/${waNum(t)}" target="_blank" rel="noopener"`;
function openWA(phone,text){const n=waNum(phone),t=encodeURIComponent(text||""),web="https://wa.me/"+n+"?text="+t;
  if(isPC()){const app="whatsapp://send?"+(n?"phone="+n+"&":"")+"text="+t;let left=false;const onBlur=()=>{left=true};window.addEventListener("blur",onBlur,{once:true});
    try{window.location.href=app}catch(e){}
    setTimeout(()=>{window.removeEventListener("blur",onBlur);if(left||document.hidden)return;
      sheet(`<h2>WhatsApp non si è aperto?</h2><p class="hint">A volte il browser blocca l'apertura dell'app. Controlla che WhatsApp sia aperto sul PC e riprova, oppure usa WhatsApp Web.</p><button class="cta" id="wa-r">Riprova con l'app</button><a class="ghost" style="display:block;text-align:center;text-decoration:none" target="whatsapp" rel="noopener" href="https://web.whatsapp.com/send?${n?"phone="+n+"&":""}text=${t}">Apri WhatsApp Web</a><button class="ghost" data-a="close">Chiudi</button>`);
      const r=$("#wa-r");if(r)r.onclick=()=>{closeSheet();openWA(phone,text)}},1800);return}
  const w=window.open(web,"_blank");if(!w)window.location.href=web}
async function sendSum(id,dl){const d=sumData(id);if(!d){toast("Noleggio non trovato");return}
  let u8;try{u8=mkPdf(d.o)}catch(e){console.warn(e);toast("Non riesco a creare il PDF");return}
  const name="Riepilogo prenotazione"+(d.c?" "+d.c.name.replace(/[^A-Za-zÀ-ÿ ]/g,"").trim():"")+".pdf",file=new File([u8],name,{type:"application/pdf"}),text=msgOf(d.c);
  const down=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove()};
  if(dl){down();toast("PDF scaricato");return}
  try{if(!isPC()&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text,title:"Riepilogo prenotazione"});return}}catch(e){if(e&&e.name==="AbortError")return;console.warn(e)}
  if(isPC()){const canSh=!!(navigator.canShare&&navigator.canShare({files:[file]}));
    sheet(`<h2>Invia il riepilogo</h2><p class="hint">${d.c&&d.c.phone?"Cliente: <b>"+esc(d.c.name)+"</b> · "+esc(d.c.phone):"Il cliente non ha un numero salvato: lo sceglierai su WhatsApp."}</p>
    ${canSh?`<button class="cta" id="sm-sh">Invia il PDF con WhatsApp</button><p class="hint" style="margin:6px 0 12px">Si apre la finestra "Condividi" di Windows: scegli <b>WhatsApp</b> e poi il cliente. Il PDF e il messaggio di conferma vengono inseriti da soli.</p>`:""}
    <button class="${canSh?"ghost":"cta"}" id="sm-dl">Scarica il PDF e apri la chat</button><p class="hint" style="margin:6px 0 12px">Si apre la chat del cliente. Il messaggio di conferma è già <b>copiato</b>: se nella chat non compare, premi <b>Ctrl+V</b>. Poi trascina dentro il PDF appena scaricato (lo trovi in "Download").</p>
    <button class="ghost" data-a="close">Chiudi</button>`);
    const sh=$("#sm-sh");if(sh)sh.onclick=async()=>{try{await navigator.share({files:[file],text,title:"Riepilogo prenotazione"});closeSheet()}catch(e){if(e&&e.name==="AbortError")return;console.warn(e);toast("Condivisione non riuscita: usa l'altro tasto")}};
    $("#sm-dl").onclick=async()=>{try{await navigator.clipboard.writeText(text)}catch(e){}down();openWA(d.c&&d.c.phone,text);closeSheet();toast("Messaggio copiato: se nella chat non c'è, premi Ctrl+V. Poi trascina il PDF")};return}
  down();
  setTimeout(()=>openWA(d.c&&d.c.phone,text),600);toast("PDF scaricato: allegalo nella chat WhatsApp")}
function accept(id){const r=S.rents.find(x=>x.id===id),v=verdict(r);
  if(!v.ok&&!confirm("Attenzione: non hai abbastanza "+[...new Set(v.rows.filter(x=>!x.ok).map(x=>x.name))].join(", ")+" nelle date richieste. Accetto lo stesso?"))return;
  const dts=Date.now();grpOf(r).forEach(x=>{x.st="ok";x.rq=1;x.dec=dts;if(!+x.price)x.price=calc(x.lines,x.start,x.end)});save();render();sheet(`<h2>Richiesta accettata ✓</h2><p class="hint">Vuoi mandare subito al cliente il riepilogo della prenotazione in PDF su WhatsApp?</p><button class="cta" data-a="sum" data-r="${id}">📄 Invia riepilogo su WhatsApp</button><button class="ghost" data-a="close">Più tardi</button>`)}
/* Consegna: la bici risulta consegnata solo dopo aver scelto come paga */
function delivForm(id){const r=S.rents.find(x=>x.id===id);if(!r)return;const D=due(r),c=cust(r.cust),pd=paid(r);
  const fin=(a,ac)=>{r.del=nowS();if(a>0){const p={d:nowS(),a,m:"contanti",dv:1};if(ac)p.ac=1;r.pays=(r.pays||[]).concat([p])}save();closeSheet();render();const m=due(r);toast(a>0?(m>0?"Consegnata · acconto "+eur(a)+", mancano "+eur(m):"Consegnata · incassati "+eur(a)):m>0?"Consegnata · da incassare "+eur(m):"Consegna registrata")};
  if(!(D>0))return fin(0);
  sheet(`<h2>Consegna${c?" · "+esc(c.name):""}</h2><div class="dvt"><small>Da pagare</small><b>${eur(D)}</b>${pd>0?`<small>su ${eur(+r.price||0)}, già presi ${eur(pd)}</small>`:""}</div>
   <button class="cta alt" id="dv-t">Paga tutto · ${eur(D)}</button><button class="ghost dvb" id="dv-a">Lascia un acconto</button>
   <div id="dv-f" hidden><label class="f"><span>Quanto lascia adesso €</span><input id="dv-i" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done"></label><p class="hint" id="dv-m"></p><button class="cta" id="dv-ok">Segna acconto e consegna</button></div>
   <button class="ghost dvb" id="dv-d">Paga dopo</button><button class="ghost" id="dv-x">Annulla, non consegnata</button>`);
  const v=()=>Math.round((parseFloat($("#dv-i").value.replace(/\s/g,"").replace(",","."))||0)*100)/100;
  $("#dv-t").onclick=()=>fin(D);$("#dv-d").onclick=()=>fin(0);$("#dv-x").onclick=()=>closeSheet();
  $("#dv-a").onclick=()=>{$("#dv-f").hidden=false;$("#dv-a").hidden=true;$("#dv-i").focus()};
  $("#dv-i").oninput=()=>{const a=v();$("#dv-m").textContent=a>D?"È più di quello che deve pagare: "+eur(D):a>0?"Restano da pagare "+eur(Math.round((D-a)*100)/100):""};
  const ok=()=>{const a=v();if(!(a>0)){toast("Scrivi quanto lascia");$("#dv-i").focus();return}if(a>D){toast("Deve pagare "+eur(D));$("#dv-i").focus();return}fin(a,a<D)};
  $("#dv-ok").onclick=ok;$("#dv-i").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if(!e.repeat)ok()}}}
function payRent(id){const r=S.rents.find(x=>x.id===id),d=due(r);const v=prompt("Quanto incassi? (€)",String(d));if(v===null)return;const a=parseFloat(String(v).replace(",","."));if(!(a>0))return;
  r.pays=(r.pays||[]).concat([{d:nowS(),a,m:"contanti"}]);save();toast("Incasso registrato");openRent(id);render()}
function retRent(id){const r=S.rents.find(x=>x.id===id);r.ret=nowS();
  const real=calc(r.lines,r.start,r.ret);
  if(P(r.ret)>P(r.end)&&real>(+r.price||0)){const v=confirm("Rientro in ritardo. Aggiorno il prezzo a "+eur(real)+" (era "+eur(+r.price||0)+")?");if(v){r.p0=r.price;r.price=real}}
  r.db0=!!r.depBack;if(+r.dep&&!r.depBack&&confirm("Cauzione di "+eur(+r.dep)+" restituita?"))r.depBack=true;
  const dd=due(r);if(dd>0&&confirm("Il cliente paga ora? Registro l'incasso di "+eur(dd)+"."))r.pays=(r.pays||[]).concat([{d:nowS(),a:dd,m:"contanti"}]);
  save();closeSheet();toast("Rientro registrato");render()}
// ---- INVENTARIO ----

// ---- RIPARAZIONI DELLE BICI A NOLEGGIO (pezzi scalati dal Magazzino) ----
const JL=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}};
function mCat(){let best=null,bu=-1;["rp_rcat","bk_rcat"].forEach(k=>{try{const j=JSON.parse(localStorage.getItem(k)||"null");if(j&&Array.isArray(j.items)&&(j.u||0)>bu){best=j.items;bu=j.u||0}}catch(e){}});
  try{const D=JSON.parse(localStorage.getItem("rc_data")||"null"),lu=+localStorage.getItem("rc_lu")||0;if(D&&Array.isArray(D.items)&&(!best||lu>bu))best=D.items}catch(e){}
  if(!best)return null;const pend={};JL("bk_out").concat(JL("rp_out")).forEach(x=>pend[x.i]=(pend[x.i]||0)+(+x.q||0));
  return best.map(i=>Object.assign({},i,{qty:Math.max(0,(parseInt(i.qty)||0)-(pend[i.id]||0))}))}
function mQueue(oldP,newP){const sum=L=>{const m={};(L||[]).forEach(r=>{if(r&&r.id)m[r.id]=(m[r.id]||0)+(+r.q||0)});return m},a=sum(oldP),b=sum(newP),ev=[];
  new Set(Object.keys(a).concat(Object.keys(b))).forEach(id=>{const df=(b[id]||0)-(a[id]||0);if(df)ev.push({id:"bk"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),i:id,q:df,t:Date.now()})});
  if(!ev.length)return 0;try{localStorage.setItem("bk_out",JSON.stringify(JL("bk_out").concat(ev)))}catch(e){return 0}try{window.__bkUse&&window.__bkUse()}catch(e){}return ev.reduce((s,x)=>s+x.q,0)}
const mCost=P=>{const C=mCat()||[],m={};C.forEach(x=>m[x.id]=x);let c=0,miss=0;(P||[]).forEach(r=>{const it=m[r.id];if(it&&+it.ca>0)c+=Math.round(+it.ca*1.22*100)/100*(+r.q||1);else miss++});return {c:Math.round(c*100)/100,miss}};
const MES3=["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"],mdd=s=>{const d=P(String(s).slice(0,10)+"T12:00");return d.getDate()+" "+MES3[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?" "+d.getFullYear():"")};
function rMnt(){S.mnt=S.mnt||[];const L=S.mnt.slice().sort((a,b)=>String(b.d).localeCompare(String(a.d))||(b.ts||0)-(a.ts||0)),mo=ymd(new Date()).slice(0,7),M=L.filter(x=>String(x.d).slice(0,7)===mo);
  const pz=M.reduce((s,x)=>s+(x.ps||[]).reduce((a,r)=>a+(+r.q||0),0),0),co=mCost(M.flatMap(x=>x.ps||[]));
  main.innerHTML=`<button class="cta" data-a="mnew" style="margin:2px 0 12px">＋ Nuova riparazione</button>
  <section class="card mstat"><div><b>${M.length}</b><small>riparazioni questo mese</small></div><div><b>${pz}</b><small>pezzi montati</small></div><div><b>${co.c?eur(co.c):"—"}</b><small>costo dei pezzi</small></div></section>
  ${L.length?`<div class="lst2">${L.map(x=>{const it=item(x.it);return `<div class="mrw" data-a="medit" data-i="${x.id}"><div class="mdt">${esc(mdd(x.d))}</div><div class="mtx"><b>${esc(it?it.name:"Bici")}</b>${x.lv?`<span>${esc(x.lv)}</span>`:""}${(x.ps||[]).length?`<div class="mps">${x.ps.map(r=>`<i>${+r.q>1?r.q+"× ":""}${esc(r.n)}</i>`).join("")}</div>`:""}</div></div>`}).join("")}</div>`:'<p class="em">Nessuna riparazione ancora. Quando ripari una bici a noleggio con pezzi nuovi, registrala qui: i pezzi si tolgono dal Magazzino.</p>'}`}
function mForm(id){S.mnt=S.mnt||[];const old=S.mnt.find(x=>x.id===id),n=!old,x=old?JSON.parse(JSON.stringify(old)):{id:uid(),d:ymd(new Date()),it:(S.items.find(i=>i.kind==="bike")||{}).id||"",lv:"",ps:[]};
  const B=S.items.filter(i=>i.kind==="bike");let q="";
  sheet(`<h2>${n?"Nuova riparazione":"Riparazione"}</h2><p class="hint" style="margin:-4px 0 12px">Bici a noleggio · i pezzi si tolgono dal Magazzino</p>
  <div class="row2"><label class="f"><span>Data</span><input id="m-d" type="date" value="${esc(x.d)}"></label><label class="f"><span>Modello</span><select id="m-it">${B.map(i=>`<option value="${i.id}"${i.id===x.it?" selected":""}>${esc(i.name)}</option>`).join("")}</select></label></div>
  <label class="f"><span>Cosa hai fatto</span><textarea id="m-lv" rows="2" placeholder="es. cambio copertone posteriore e pattini">${esc(x.lv)}</textarea></label>
  <h3 style="margin-top:6px">Pezzi montati</h3><div id="m-ps"></div>
  <input class="search" id="m-q" placeholder="Cerca un pezzo nel Magazzino…" autocomplete="off" style="margin-top:8px"><div id="m-res"></div>
  <button class="cta" id="m-s">${n?"Salva":"Salva modifiche"}</button>${n?"":'<button class="ghost bad" id="m-x">Elimina riparazione</button>'}<button class="ghost" data-a="close">Annulla</button>`);
  const C=()=>mCat();
  const drawP=()=>{$("#m-ps").innerHTML=x.ps.length?x.ps.map((r,k)=>`<div class="mpr"><span>${esc(r.n)}${(r.u||1)>1?`<small style="display:block;color:var(--mut);font-size:12px">${r.u} pz ogni volta</small>`:""}</span><div class="stp"><button type="button" data-mq="${k}" data-v="-1">−</button><b>${r.q}</b><button type="button" data-mq="${k}" data-v="1">+</button></div><button type="button" class="mrm" data-mr="${k}" aria-label="Togli">✕</button></div>`).join(""):'<p class="em" style="padding:6px 2px">Nessun pezzo. Cercalo qui sotto.</p>'};
  const nz=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  const drawR=()=>{const cat=C(),el=$("#m-res");if(!cat){el.innerHTML='<p class="em" style="padding:8px 2px">Non vedo il Magazzino su questo dispositivo: apri l\'app Magazzino una volta, oppure accedi all\'account.</p>';return}
    const W=nz(q).split(" ").filter(Boolean);if(!W.length){el.innerHTML="";return}
    const R=cat.filter(i=>{const h=" "+nz((i.name||"")+" "+(i.code||"")+" "+(i.cat||""));return W.every(w=>/^\d+$/.test(w)?new RegExp("[^0-9]"+w+"(?![0-9])").test(h):h.includes(w))}).slice(0,8);
    el.innerHTML=R.length?R.map(i=>`<button type="button" class="mres" data-madd="${i.id}"><span>${esc(i.name)}${i.code?`<small>${esc(i.code)}</small>`:""}</span><em class="${i.qty>0?"":"z"}">${i.qty>0?i.qty+" in magazzino":"esaurito"}${(parseInt(i.uso)||1)>1?" · "+parseInt(i.uso)+" alla volta":""}</em></button>`).join(""):'<p class="em" style="padding:8px 2px">Nessun pezzo trovato.</p>'};
  drawP();drawR();
  $("#m-q").oninput=e=>{q=e.target.value;drawR()};
  $("#sh").onclick=e=>{const ad=e.target.closest("[data-madd]");if(ad){const it=(C()||[]).find(i=>i.id===ad.dataset.madd);if(!it)return;const U=Math.max(1,parseInt(it.uso)||1),ex=x.ps.find(r=>r.id===it.id);if(ex)ex.q+=U;else x.ps.push({id:it.id,n:it.name,q:U,u:U});q="";$("#m-q").value="";drawP();drawR();$("#m-q").focus();return}
    const mq=e.target.closest("[data-mq]");if(mq){const r=x.ps[+mq.dataset.mq],U=Math.max(1,r.u||1);r.q=Math.max(U,r.q+ (+mq.dataset.v)*U);drawP();return}
    const mr=e.target.closest("[data-mr]");if(mr){x.ps.splice(+mr.dataset.mr,1);drawP();return}};
  $("#m-s").onclick=()=>{x.d=$("#m-d").value||ymd(new Date());x.it=$("#m-it").value;x.lv=$("#m-lv").value.trim();if(!x.it){toast("Scegli il modello");return}if(!x.lv&&!x.ps.length){toast("Scrivi cosa hai fatto o aggiungi un pezzo");return}
    x.ts=x.ts||Date.now();const k=mQueue(old?old.ps:[],x.ps);if(n)S.mnt.push(x);else Object.assign(old,x);save();closeSheet();render();toast(k>0?"Salvata · "+k+(k===1?" pezzo tolto":" pezzi tolti")+" dal Magazzino":k<0?"Salvata · "+(-k)+(k===-1?" pezzo rimesso":" pezzi rimessi")+" nel Magazzino":"Riparazione salvata")};
  if(!n)$("#m-x").onclick=()=>{if(!confirm("Eliminare questa riparazione? I pezzi tornano nel Magazzino."))return;mQueue(old.ps,[]);S.mnt=S.mnt.filter(y=>y.id!==old.id);save();closeSheet();render();toast("Eliminata · pezzi rimessi nel Magazzino")}}
window.addEventListener("bk-rcat",()=>{if(tab==="mnt"&&$("#ov").hidden)render()});
const CATS={bike:"Bici",acc:"Accessori"};
function rInv(){
  const grp=k=>S.items.filter(i=>k==="bike"?i.kind==="bike":i.kind!=="bike");
  const card=i=>{const f=free(i,nowS(),nowS());return `<div class="ic" data-a="iedit" data-i="${i.id}"><div><b>${esc(i.name)}</b><small>${esc(i.cat||"")}${+i.shop?" · "+i.shop+" in officina":""}</small></div><div class="qty"><b>${f}</b><small>ora libere su ${i.qty}</small></div></div>`};
  main.innerHTML=`${["bike","acc"].map(k=>`<h3>${CATS[k]}</h3><div class="lst2">${grp(k).map(card).join("")||'<p class="em">Nulla ancora.</p>'}</div>`).join("")}`}
function rLis(){const hasB=S.items.some(i=>i.kind==="bike"),acs=S.items.filter(i=>i.kind!=="bike");const bk=S.items.find(i=>i.kind==="bike")||{kind:"bike",id:"_b",rates:{}};
  const row=(n,i,act)=>`<div class="lr" ${act}><span>${n}</span><b>${eur(dayP(i,1))}</b><b>${eur(dayP(i,3))}</b><b>${eur(dayP(i,7))}</b><b>${eur(dayP(i,14))}</b><b>${eur(dayP(i,30))}</b></div>`;
  const head='<div class="lh"><span></span><b>1g</b><b>3g</b><b>7g</b><b>14g</b><b>30g</b></div>';
  main.innerHTML=`<p class="hint" style="margin:4px 2px 8px">Prezzo del noleggio completo per N giorni. Tocca una riga per modificare i prezzi; i giorni che non scrivi li calcolo io.</p>
  <h3>Bici</h3><section class="card"><div class="ltab">${head}${row("Tutte le bici",bk,'data-a="lbike"')}</div><button class="ghost" data-a="lbike">Modifica listino bici</button></section>
  <h3>Accessori</h3>${acs.length?`<section class="card"><div class="ltab">${head}${acs.map(i=>row(esc(i.name),i,`data-a="ltacc" data-i="${i.id}"`)).join("")}</div></section>`:'<p class="em">Nessun accessorio: aggiungili in Inventario.</p>'}`}
function accTarForm(id){const i=item(id);if(!i)return;const R=norm(i).rates;
  sheet(`<h2>Listino · ${esc(i.name)}</h2><p class="hint">Prezzo del noleggio completo. I giorni che non scrivi li calcolo io.</p>
  <div class="tar">${TIERS.map(n=>`<label class="f"><span>${n===14?"2 settimane (14 giorni)":n===30?"1 mese (30 giorni)":n===1?"1 giorno":n===7?"7 giorni (1 settimana)":n+" giorni"}</span><input id="i-t${n}" type="number" inputmode="decimal" step="0.5" value="${R.tar[n]||""}"></label>`).join("")}</div>
  <button class="ghost" data-a="ifill">Riempi 2–7 giorni dal prezzo di 1 giorno</button>
  <div class="acts"><button class="cta" data-a="ltsave" data-i="${id}">Salva listino</button></div><button class="ghost" data-a="close">Annulla</button>`)}
function lbikeForm(){const T=S.tarBike||(tarOf({kind:"bike"}),S.tarBike)||{};
  sheet(`<h2>Listino bici</h2><p class="hint">Vale per tutte le bici, qualunque tipo. Scrivi quanto costa il noleggio completo. I giorni che non scrivi (es. 10 giorni) li calcolo io combinando i prezzi.</p>
  <div class="tar">${TIERS.map(n=>`<label class="f"><span>${n===14?"2 settimane (14 giorni)":n===30?"1 mese (30 giorni)":n===1?"1 giorno":n===7?"7 giorni (1 settimana)":n+" giorni"}</span><input id="lb-${n}" type="number" inputmode="decimal" step="0.5" value="${T[n]||""}"></label>`).join("")}</div>
  <button class="ghost" data-a="lbfill">Riempi 2–7 giorni dal prezzo di 1 giorno</button>
  <div class="acts"><button class="cta" data-a="lbsave">Salva listino</button></div><button class="ghost" data-a="close">Annulla</button>`)}
function itemForm(id){const i=item(id)||{id:uid(),kind:"bike",name:"",cat:"",qty:1,shop:0,rates:{},notes:""};const isNew=!item(id);const R=norm(i).rates;
  sheet(`<h2>${isNew?"Nuovo elemento":"Modifica"}</h2>
  <div class="seg2"><button data-a="ik" data-k="bike" class="${i.kind==="bike"?"on":""}">🚲 Bici</button><button data-a="ik" data-k="acc" class="${i.kind!=="bike"?"on":""}">🪖 Accessorio</button></div>
  <label class="f"><span>Nome</span><input id="i-n" value="${esc(i.name)}" placeholder="es. City adulto"></label>
  <div class="row2"><label class="f"><span>Quantità</span><input id="i-q" type="number" inputmode="numeric" value="${i.qty}"></label><label class="f"><span>In officina</span><input id="i-s" type="number" inputmode="numeric" value="${i.shop||0}"></label></div>
  <label class="f"><span>Note</span><input id="i-t" value="${esc(i.notes||"")}"></label>
  <div class="acts"><button class="cta" data-a="isave" data-i="${i.id}" data-k="${i.kind}">Salva</button></div>
  ${isNew?"":`<button class="ghost bad" data-a="idel" data-i="${i.id}">Elimina</button>`}<button class="ghost" data-a="close">Annulla</button>`)}
// ---- CLIENTI ----
function rCust(){const q=ccf.toLowerCase();const L=S.custs.filter(c=>!q||(c.name+" "+(c.phone||"")).toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
  main.innerHTML=`<input class="search" id="cs" placeholder="Cerca cliente…" value="${esc(ccf)}"><div class="lst2">${L.map(c=>{const n=S.rents.filter(r=>r.cust===c.id&&r.st==="ok").length;return `<div class="ic" data-a="cedit" data-c="${c.id}"><div><b>${esc(c.name)}${cnIco(c.name,c.phone)}</b><small>${esc(c.phone||"senza telefono")}${c.doc?" · 📎 documento":""}</small></div><div class="qty"><b>${n}</b><small>noleggi</small></div></div>`}).join("")||'<p class="em">Nessun cliente.</p>'}</div>`;
  $("#cs").oninput=e=>{ccf=e.target.value;const p=e.target.selectionStart;rCust();const x=$("#cs");x.focus();x.setSelectionRange(p,p)}}
function custForm(id){let c=custForm.override||cust(id)||{id:uid(),name:"",phone:"",email:"",notes:"",doc:"",docn:""};const isNew=!cust(c.id);
  const all=S.rents.filter(r=>r.cust===c.id).sort((a,b)=>P(b.start)-P(a.start)),hist=all.filter(r=>r.st==="ok"),tot=hist.reduce((a,r)=>a+(+r.price||0),0),dueT=hist.reduce((a,r)=>a+due(r),0);
  sheet(`<h2>${isNew?"Nuovo cliente":esc(c.name)}</h2>
  <label class="f"><span>Nome e cognome</span><input id="c-n" value="${esc(c.name)}"></label>
  <label class="f"><span>Telefono</span><input id="c-p" type="tel" value="${esc(c.phone||"")}"></label>
  <label class="f"><span>Email</span><input id="c-e" type="email" value="${esc(c.email||"")}"></label>
  <label class="f"><span>N° documento</span><input id="c-dn" value="${esc(c.docn||"")}"></label>
  <div class="docbox"><span>Foto del documento</span>${c.doc?`<img src="${c.doc}" alt="Documento" id="c-img"><div class="row2"><label class="ghost filebtn">Cambia<input type="file" accept="image/*" capture="environment" id="c-f" hidden></label><button class="ghost bad" data-a="cdoc0">Elimina foto</button></div>`:`<label class="ghost filebtn">📷 Scatta o scegli foto<input type="file" accept="image/*" capture="environment" id="c-f" hidden></label>`}</div>
  <label class="f"><span>Note</span><input id="c-t" value="${esc(c.notes||"")}"></label>
  ${all.length?`<h3 class="sh">Storico prenotazioni</h3><div class="stat"><div><b>${hist.length}</b><small>noleggi</small></div><div><b>${eur(tot)}</b><small>totale</small></div><div class="${dueT>0?"warn":""}"><b>${eur(dueT)}</b><small>da incassare</small></div></div><div class="lst2 mini">${all.map(r=>{const st=stOf(r);return `<div class="rc ${st}" data-a="open" data-r="${r.id}"><div class="rt"><b>${fd(r.start)}${r.start.slice(0,10)!==endOf(r).slice(0,10)?" → "+fd(endOf(r)):""}</b><span class="tag ${st}">${STL[st]}</span></div><div class="rs">${esc(sumLines(r))}</div><div class="rp"><b>${eur(+r.price||0)}</b>${r.st==="ok"&&due(r)>0?`<span class="due">da incassare ${eur(due(r))}</span>`:r.st==="ok"?'<span class="okp">pagato</span>':""}</div></div>`}).join("")}</div>`:""}
  ${c.phone?`<div class="row2"><a class="ghost" href="tel:${esc(c.phone)}">📞 Chiama</a><a class="ghost" ${waHref(c.phone)}>💬 WhatsApp</a></div>`:""}
  <div class="acts"><button class="cta" data-a="csave" data-c="${c.id}">Salva</button></div>
  ${isNew?"":`<button class="ghost bad" data-a="cdel" data-c="${c.id}">Elimina cliente</button>`}<button class="ghost" data-a="close">Chiudi</button>`);
  if(c._n0===undefined&&!custForm.override)c=Object.assign({},c,{notes:isNew?"":custNote(c.name,c.phone)}),c._n0=c.notes,($("#c-t")||{}).value=c.notes;
  custForm.cur=Object.assign({},c);
  if(c.hasDoc&&!c.doc&&window.__cloud){const box=$(".docbox");box.insertAdjacentHTML("beforeend","<small id=\"c-ld\">Carico la foto…</small>");window.__cloud.getDoc(c.id).then(d=>{if(!d||!$("#c-ld")||custForm.cur.id!==c.id)return;custForm.cur.doc=d;custKeep();custForm.override=custForm.cur;custForm(c.id);custForm.override=null}).catch(()=>{const x=$("#c-ld");if(x)x.textContent="Foto non disponibile ora."})}
  const f=$("#c-f");if(f)f.onchange=async e=>{const fi=e.target.files[0];if(!fi)return;const d=await shrink(fi,1400,0.72);custForm.cur.doc=d;custKeep();custForm.override=custForm.cur;custForm(c.id);custForm.override=null}}
function custKeep(){const c=custForm.cur;c.name=($("#c-n")||{}).value||c.name;c.phone=($("#c-p")||{}).value||"";c.email=($("#c-e")||{}).value||"";c.docn=($("#c-dn")||{}).value||"";c.notes=($("#c-t")||{}).value||""}
function shrink(file,max,q){return new Promise(res=>{const im=new Image,u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL("image/jpeg",q))};im.src=u})}
// ---- INCASSI ----
function rMoney(){
  const now=new Date(),t0=ymd(now),m0=t0.slice(0,7),y0=t0.slice(0,4);
  const inP=d=>mf==="oggi"?d.slice(0,10)===t0:mf==="mese"?d.slice(0,7)===m0:mf==="anno"?d.slice(0,4)===y0:true;
  const pays=[];S.rents.forEach(r=>(r.pays||[]).forEach(p=>pays.push({...p,r})));
  const sel=pays.filter(p=>inP(p.d)),tot=sel.reduce((a,p)=>a+p.a,0);
  const crediti=S.rents.filter(r=>r.st==="ok").reduce((a,r)=>a+due(r),0);
  const rents=S.rents.filter(r=>r.st==="ok"&&inP(r.start));
  const byItem={};rents.forEach(r=>{const tq=r.lines.reduce((a,l)=>a+l.q,0)||1;r.lines.forEach(l=>{const it=item(l.item);const k=it?it.name:"?";byItem[k]=(byItem[k]||0)+(+r.price||0)*l.q/tq})});
  const top=Object.entries(byItem).sort((a,b)=>b[1]-a[1]).slice(0,6),topMax=top.length?top[0][1]:1;
  const days=[];for(let i=13;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);const k=ymd(d);days.push({k,d,v:pays.filter(p=>p.d.slice(0,10)===k).reduce((a,p)=>a+p.a,0)})}
  const dm=Math.max(1,...days.map(x=>x.v));
  main.innerHTML=`<div class="seg">${[["oggi","Oggi"],["mese","Mese"],["anno","Anno"],["tutto","Tutto"]].map(([k,n])=>`<button data-a="mf" data-k="${k}" class="${mf===k?"on":""}">${n}</button>`).join("")}</div>
  <section class="card big2"><small>Incassato</small><b>${eur(tot)}</b><div class="sub2"><span>${rents.length} noleggi</span><span>${rents.length?eur(rents.reduce((a,r)=>a+(+r.price||0),0)/rents.length)+" in media":"—"}</span></div></section>
  <section class="card ${crediti>0?"warnc":""}"><div class="rh"><b>Da incassare</b><b class="due">${eur(crediti)}</b></div>${S.rents.filter(r=>r.st==="ok"&&due(r)>0).slice(0,5).map(r=>{const c=cust(r.cust);return `<div class="it" data-a="open" data-r="${r.id}"><div><b>${esc(c?c.name:"?")}</b><small>${fd(r.start)} · ${esc(sumLines(r))}</small></div><b>${eur(due(r))}</b></div>`}).join("")||'<p class="em">Tutto incassato 👍</p>'}</section>
  <section class="card"><div class="rh"><b>Ultimi 14 giorni</b></div><div class="chart">${days.map(x=>`<div class="cb"><i style="height:${Math.max(2,100*x.v/dm)}%" title="${eur(x.v)}"></i><small>${x.d.getDate()}</small></div>`).join("")}</div></section>
  <section class="card"><div class="rh"><b>Cosa rende di più</b></div>${top.map(([n,v])=>`<div class="hb"><span>${esc(n)}</span><div><i style="width:${100*v/topMax}%"></i></div><b>${eur(v)}</b></div>`).join("")||'<p class="em">Nessun dato nel periodo.</p>'}</section>`}
// ---- IMPOSTAZIONI ----
function settings(){sheet(`<h2>Impostazioni</h2><label class="f"><span>Nome del noleggio</span><input id="s-b" value="${esc(S.biz)}"></label>
  <label class="f"><span>Indirizzo (nel riepilogo PDF)</span><input id="s-ad" value="${esc(addr())}"></label>
  <label class="f"><span>Telefono WhatsApp (nel riepilogo PDF)</span><input id="s-tel" type="tel" value="${esc(tel())}"></label>
  <label class="f"><span>Messaggio che accompagna il PDF · usa {nome} {ritiro} {rientro} {tol}</span><textarea id="s-ms" rows="5">${esc(S.msg||MSG0)}</textarea></label>
  <label class="f"><span>Ritiro dalle (non prima)</span><input id="s-pk" type="time" value="${pickup()}"></label>
  <label class="f"><span>Riconsegna entro le (del giorno dopo)</span><input id="s-co" type="time" value="${retBy()}"></label>
  <label class="f"><span>Ritardo consentito (minuti) · oltre conta un giorno in più</span><input id="s-tl" type="number" inputmode="numeric" min="0" max="180" step="5" value="${tol()}"></label>
  <div class="acts"><button class="cta" data-a="sbiz">Salva</button></div>
  <button class="ghost" data-a="cloud">☁︎ Account, notifiche e modulo clienti</button>
  <p class="hint">Backup: salva i dati in un file e riportali se cambi telefono.</p>
  <div class="row2"><button class="ghost" data-a="sexp">⬇︎ Esporta</button><label class="ghost filebtn">⬆︎ Importa<input type="file" accept="application/json" id="s-f" hidden></label></div>
  <button class="ghost" data-a="sdemo">Carica dati di esempio</button><button class="ghost bad" data-a="sreset">Cancella tutto</button><button class="ghost" data-a="close">Chiudi</button>`);
  $("#s-f").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(!j.items||!j.rents)throw 0;if(confirm("Sostituisco tutti i dati con quelli del backup?")){S=Object.assign({biz:"Bike & Scooter Lab",items:[],custs:[],rents:[]},j);save();closeSheet();render();toast("Backup importato")}}catch(x){toast("File non valido")}}}
function account(){const c=window.__cloud;
  if(!c){sheet(`<h2>Account</h2><p class="hint">Il servizio online non è raggiungibile ora. L'app funziona comunque sul telefono.</p><button class="ghost" data-a="close">Chiudi</button>`);return}
  const u=c.user();
  if(!u){sheet(`<h2>Accedi</h2><p class="hint">Serve per ricevere le richieste dei clienti con la notifica e per tenere i dati al sicuro online.</p>
   <label class="f"><span>Email</span><input id="a-e" type="email" autocomplete="username"></label>
   <label class="f"><span>Password (min. 6 caratteri)</span><input id="a-p" type="password" autocomplete="current-password"></label>
   <div class="acts"><button class="cta" data-a="alog">Accedi</button></div><button class="ghost" data-a="areg">Prima volta? Crea account</button><button class="ghost" data-a="arst">Password dimenticata</button><button class="ghost" data-a="close">Chiudi</button>`);return}
  const l=c.link(),pu=c.pushOn();
  sheet(`<h2>Account</h2><p class="hint">Collegato come <b>${esc(u.email)}</b> · ${esc(c.status())}</p>
   <div class="card2"><b>Modulo per i clienti</b><p class="hint">Invia questo link ai clienti su WhatsApp: compilano date e bici, vedono il prezzo e la richiesta arriva qui.</p>
   <input id="a-l" readonly value="${esc(l)}"><div class="row2"><button class="ghost" data-a="acopy">Copia link</button><button class="cta" data-a="awa">Invia su WhatsApp</button></div>
   <a class="ghost" href="${esc(l)}" target="_blank" rel="noopener">Apri il modulo</a></div>
   <div class="card2"><b>Notifiche</b><p class="hint">${pu?"Attive su questo telefono.":"Attivale per sapere subito quando arriva una richiesta."}</p>${pu?`<button class="cta" data-a="aping">Invia notifica di prova</button><button class="ghost" data-a="apush" style="font-size:12px;padding:8px;opacity:.7;margin-top:6px">Rigenera notifiche (solo se non arrivano)</button>`:`<button class="cta" data-a="apush">Attiva notifiche</button>`}</div>
   <button class="ghost bad" data-a="aout">Esci</button><button class="ghost" data-a="close">Chiudi</button>`)}
// richieste dei clienti (dal modulo online) -> noleggio in attesa
function addReq(q){if(S.rents.some(r=>r.rid===q.id))return false;
  const dg=x=>String(x||"").replace(/\D/g,"");let c=q.p&&S.custs.find(x=>dg(x.phone)&&dg(x.phone)===dg(q.p));
  if(!c){c={id:uid(),name:q.n||"Cliente",phone:q.p||"",email:"",notes:""};S.custs.push(c)}
  const G={};(q.lines||[]).filter(l=>item(l.item)&&l.q>0).forEach(l=>{const s=l.s||q.s,e=l.e||q.e,k=s+"|"+e;(G[k]=G[k]||{s,e,lines:[]}).lines.push({item:l.item,q:Math.min(99,l.q|0)})});
  const note=String(q.note||"").slice(0,600)+(q.lang==="en"?" [cliente in inglese]":"");
  Object.values(G).forEach(g=>S.rents.push({id:uid(),rid:q.id,grp:q.id,cust:c.id,lines:g.lines,start:g.s,end:g.e,price:calc(g.lines,g.s,g.e),pays:[],dep:0,notes:note,st:"req",created:nowS()}));
  return true}
function pubData(){return {biz:S.biz,cutoff:cutoff(),retBy:retBy(),tol:tol(),pickup:pickup(),items:S.items.filter(i=>i.qty>0).map(i=>({id:i.id,name:i.name,kind:i.kind,note:String(i.notes||"").slice(0,200),tar:Object.assign({},tarOf(i))}))}}
function applyCloud(o,u){S=Object.assign({biz:"Bike & Scooter Lab",items:[],custs:[],rents:[]},o);if(!S.v831){delete S.cutoff;S.v831=1}S.items.forEach(norm);try{localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem("bk_lu",String(u))}catch(e){}render()}
function demo(){const d0=new Date();const at=(o,h,m=0)=>{const d=new Date(d0);d.setDate(d.getDate()+o);d.setHours(h,m,0,0);return dtl(d)};
  const I=(name,kind,qty,cat,r,shop=0)=>({id:uid(),name,kind,qty,cat,rates:r,shop});
  const it=[I("City adulto","bike",5,"Bici",{d:18,w:90,f:160,m:300}),I("E-bike","bike",3,"Bici",{d:35,w:180,f:320,m:600}),I("MTB","bike",2,"Bici",{d:25,w:120,f:220,m:420},0),I("Bimbo","bike",2,"Bici",{d:12,w:60,f:110,m:200}),I("Tandem","bike",1,"Bici",{d:40,w:200,f:360,m:650}),
    I("Casco","acc",10,"Accessori",{d:2}),I("Seggiolino","acc",3,"Accessori",{d:5}),I("Lucchetto","acc",8,"Accessori",{d:1})];
  it[2].shop=1;
  const C=(n,p)=>({id:uid(),name:n,phone:p,email:"",notes:""});const cs=[C("Marco Rossi","+39 333 1234567"),C("Anna Bianchi","+39 347 7654321"),C("Luca Verdi","+39 320 1112233"),C("Sophie Martin","+33 6 12 34 56 78")];
  const L=(n,q)=>({item:it.find(x=>x.name===n).id,q});
  const R=(c,lines,s,e,extra={})=>({id:uid(),cust:cs[c].id,lines,start:s,end:e,ret:null,price:0,pays:[],dep:0,notes:"",st:"ok",created:nowS(),...extra});
  const rs=[R(0,[L("City adulto",2),L("Casco",2)],at(0,9),at(0,13),{price:28,pays:[{d:at(0,9),a:28,m:"contanti"}]}),
    R(1,[L("E-bike",1)],at(-1,10),at(0,11),{price:35,pays:[{d:at(-1,10),a:20,m:"carta"}]}),
    R(2,[L("MTB",1),L("Casco",1)],at(-2,9),at(-1,12),{price:27,pays:[{d:at(-2,9),a:27,m:"contanti"}]}),
    R(3,[L("City adulto",1),L("Bimbo",1),L("Seggiolino",1)],at(0,15),at(1,18),{price:55,pays:[]}),
    R(0,[L("City adulto",2)],at(2,9),at(3,18),{price:72,pays:[{d:at(0,8),a:20,m:"carta"}]}),
    R(1,[L("City adulto",3)],at(3,9),at(4,18),{st:"req",price:0}),
    R(2,[L("E-bike",2),L("Casco",2)],at(5,10),at(5,18),{st:"req",price:0})];
  [-8,-7,-6,-5,-4,-3].forEach((o,i)=>{const c=i%4;const it2=["City adulto","E-bike","MTB","Tandem","City adulto","Bimbo"][i];const pr=[18,35,25,40,36,12][i];rs.push(R(c,[L(it2,1)],at(o,9),at(o,18),{ret:at(o,18),price:pr,pays:[{d:at(o,9),a:pr,m:"contanti"}]}))});
  rs.forEach(r=>{if(r.st==="ok"&&P(r.start)<new Date())r.del=r.start});S.items=it;S.custs=cs;S.rents=rs;save()}
// ---- eventi ----
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-a]");if(!t)return;const a=t.dataset.a,d=t.dataset;
  if(a==="open"){if(e.target.closest("[data-a=acc],[data-a=rej],[data-a=ret],[data-a=deliv],[data-a=sum],[data-a=rdel]"))return;openRent(d.r);return}
  if(a==="acc"){e.stopPropagation();accept(d.r);return}
  if(a==="sum"){sendSum(d.r);return}
  if(a==="sumdl"){sendSum(d.r,true);return}
  if(a==="rej"){e.stopPropagation();if(confirm("Rifiutare la richiesta?")){const dts=Date.now();grpOf(S.rents.find(x=>x.id===d.r)).forEach(x=>{x.st="rej";x.rq=1;x.dec=dts});save();closeSheet();toast("Richiesta rifiutata");render()}return}
  if(a==="q")return quick(d.v);
  if(a==="avp"){const it=item(d.i),f=free(it,av.s,av.e);av.sel[d.i]=Math.min(f,(av.sel[d.i]||0)+1);return rAvail()}
  if(a==="avm"){av.sel[d.i]=Math.max(0,(av.sel[d.i]||0)-1);return rAvail()}
  if(a==="avnew"){return rentForm(null)}
  if(a==="go"){rf=d.f||rf;return setTab(d.t)}
  if(a==="rf"){rf=d.k;return rRent()}
  if(a==="mf"){mf=d.k;return rMoney()}
  if(a==="rqs"){reqSeg=d.k;return rReq()}
  if(a==="rcancel"){rentForm.active=false;setDraft(null);return closeSheet()}
  if(a==="close")return closeSheet();
  if(a==="rp"||a==="rm"){const r=rentForm.cur;r._keep&&r._keep();const l=r.lines.find(x=>x.item===d.i);if(a==="rp"){l?l.q++:r.lines.push({item:d.i,q:1})}else if(l){l.q--;if(l.q<=0)r.lines=r.lines.filter(x=>x!==l)}return rentForm.draw()}
  if(a==="rok"){const r=rentForm.cur;r._keep();if(!r.cust&&!String(r.nn||"").trim()){toast("Scrivi il nome del cliente");$("#r-c").focus();return}if(r.end<=r.start){toast("La fine deve essere dopo l'inizio");return}r._st=2;return rentForm.draw()}
  if(a==="rback"){const r=rentForm.cur;r._keep();r._st=1;return rentForm.draw()}
  if(a==="rsave")return saveRent();
  if(a==="reopen"){const r=S.rents.find(x=>x.id===d.r);if(confirm("Riapro il noleggio? Torna tra quelli in corso e le bici risultano di nuovo fuori.")){r.ret=null;if(r.p0!==undefined){r.price=r.p0;delete r.p0}if(r.db0!==undefined){r.depBack=r.db0;delete r.db0}save();closeSheet();toast("Noleggio di nuovo in corso");render()}return}
  if(a==="undel"){const r=S.rents.find(x=>x.id===d.r);const dv=(r.pays||[]).filter(p=>p.dv);delete r.del;if(dv.length&&confirm("Tolgo anche l'incasso di "+eur(dv.reduce((a,p)=>a+(+p.a||0),0))+" segnato alla consegna?"))r.pays=r.pays.filter(p=>!p.dv);save();closeSheet();toast("Consegna annullata");render();return}
  if(a==="ret"){e.stopPropagation();return retRent(d.r)}
  if(a==="deliv"){e.stopPropagation();return delivForm(d.r)}
  if(a==="pay")return payRent(d.r);
  if(a==="redit"){const r=S.rents.find(x=>x.id===d.r);return rentForm(JSON.parse(JSON.stringify(r)))}
  if(a==="rcanc"){if(confirm("Annullare il noleggio?")){S.rents.find(x=>x.id===d.r).st="canc";save();closeSheet();render()}return}
  if(a==="rdel"){e.stopPropagation();const r=S.rents.find(x=>x.id===d.r);if(!r)return;const G=S.rents.filter(x=>gid(x)===gid(r)),c=cust(r.cust),nm=c?c.name:"questo cliente";if(confirm((r.st==="req"?"Eliminare la richiesta di ":"Eliminare il noleggio di ")+nm+(G.length>1?" ("+G.length+" righe)":"")+"?\nNon si può annullare.")){const ids=new Set(G.map(x=>x.id));S.rents=S.rents.filter(x=>!ids.has(x.id));save();closeSheet();toast(r.st==="req"?"Richiesta eliminata":"Noleggio eliminato");render()}return}
  if(a==="iedit")return itemForm(d.i);
  if(a==="mnew")return mForm(null);
  if(a==="medit")return mForm(d.i);
  if(a==="lbike")return lbikeForm();
  if(a==="ltacc")return accTarForm(d.i);
  if(a==="ltsave"){const it=item(d.i),tar={};TIERS.forEach(n=>tar[n]=+$("#i-t"+n).value||"");it.rates={tar};save();closeSheet();toast("Listino salvato");return render()}
  if(a==="lbfill"){const p=+$("#lb-1").value;if(!p)return toast("Scrivi prima il prezzo di 1 giorno");for(let n=2;n<=7;n++)$("#lb-"+n).value=p*n;return}
  if(a==="lbsave"){const tar={};TIERS.forEach(n=>tar[n]=+$("#lb-"+n).value||"");S.tarBike=tar;save();closeSheet();toast("Listino salvato");return render()}
  if(a==="ifill"){const p=+$("#i-t1").value;if(!p)return toast("Scrivi prima il prezzo di 1 giorno");for(let n=2;n<=7;n++)$("#i-t"+n).value=p*n;return}
  if(a==="ik"){$$("[data-a=ik]").forEach(b=>b.classList.toggle("on",b===t));$("[data-a=isave]").dataset.k=d.k;return}
  if(a==="isave"){const n=$("#i-n").value.trim();if(!n)return toast("Scrivi un nome");const o={id:d.i,kind:d.k,name:n,cat:d.k==="bike"?"Bici":"Accessori",qty:Math.max(0,parseInt($("#i-q").value)||0),shop:Math.max(0,parseInt($("#i-s").value)||0),rates:(item(d.i)||{rates:{}}).rates||{},notes:$("#i-t").value};
    const k=S.items.findIndex(x=>x.id===o.id);k>=0?S.items[k]=o:S.items.push(o);save();closeSheet();return render()}
  if(a==="idel"){if(S.rents.some(r=>r.lines.some(l=>l.item===d.i))&&!confirm("È usato in alcuni noleggi. Eliminare lo stesso?"))return;if(confirm("Eliminare?")){S.items=S.items.filter(x=>x.id!==d.i);save();closeSheet();render()}return}
  if(a==="cedit")return custForm(d.c);
  if(a==="cdoc0"){custKeep();custForm.cur.doc="";custForm.cur.hasDoc=false;const c=Object.assign({},custForm.cur);const k=S.custs.findIndex(x=>x.id===c.id);if(k>=0){S.custs[k]=c;save()}custForm.override=c;custForm(c.id);custForm.override=null;return}
  if(a==="csave"){custKeep();const c=custForm.cur;if(c.doc)c.hasDoc=true;if(!c.name.trim())return toast("Scrivi il nome");const k=S.custs.findIndex(x=>x.id===c.id);if(String(c.notes||"")!==String(c._n0||""))c.noT=Date.now();delete c._n0;k>=0?S.custs[k]=c:S.custs.push(c);save();closeSheet();return render()}
  if(a==="cdel"){if(confirm("Eliminare il cliente e la foto del documento?")){S.custs=S.custs.filter(x=>x.id!==d.c);save();closeSheet();render()}return}
  if(a==="hday"){hd=+d.d;return render()}
  if(a==="cprev"){calM--;return render()}
  if(a==="cnext"){calM++;return render()}
  if(a==="cday"){return calDay(d.d)}
  if(a==="cnew"){closeSheet();av.s=d.d+"T"+pickup();const e=setT(P(av.s),retBy());e.setDate(e.getDate()+1);av.e=dtl(e);return rentForm(null)}
  if(a==="cloud")return account();
  if(a==="alog"||a==="areg"){const c=window.__cloud,e=$("#a-e").value.trim(),p=$("#a-p").value;if(!e||!p)return toast("Scrivi email e password");toast("Un attimo…");(a==="alog"?c.login(e,p):c.signup(e,p)).then(()=>{closeSheet();toast("Fatto!");render()}).catch(x=>toast(x.message||"Errore"));return}
  if(a==="arst"){const e=$("#a-e").value.trim();if(!e)return toast("Scrivi la tua email");window.__cloud.reset(e).then(()=>toast("Ti ho mandato una email per cambiare password")).catch(x=>toast(x.message));return}
  if(a==="aout"){if(confirm("Esci dall'account? I dati restano sul telefono.")){window.__cloud.logout().then(()=>{closeSheet();render()})}return}
  if(a==="apush"){window.__cloud.enablePush().then(()=>{toast("Notifiche attivate");account()}).catch(x=>toast(x.message||"Non riuscito"));return}
  if(a==="aping"){toast("Invio la prova… attendi fino a 1 minuto");window.__cloud.testPush().then(r=>toast(r.ok?"Inviata! Controlla il telefono":"Non consegnata: "+(r.code||"errore")+". Premi Rigenera notifiche.")).catch(x=>toast(x.message));return}
  if(a==="acopy"){const l=window.__cloud.link();(navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast("Link copiato")).catch(()=>{$("#a-l").select();toast("Tieni premuto e copia")});return}
  if(a==="awa"){const l=window.__cloud&&window.__cloud.link?window.__cloud.link():"";if(!l){toast("Accedi al tuo account per avere il link");return}openWA("","Ciao! Per richiedere il noleggio compila questo modulo: "+l);return}
  if(a==="sbiz"){S.biz=$("#s-b").value.trim()||"Noleggio Bici";S.addr=$("#s-ad").value.trim();S.tel=$("#s-tel").value.trim();S.msg=$("#s-ms").value.trim()===MSG0?"":$("#s-ms").value.trim();S.retBy=$("#s-co").value||"08:30";S.tol=Math.max(0,Math.min(180,parseInt($("#s-tl").value)||0));S.pickup=$("#s-pk").value||"09:00";save();closeSheet();return render()}
  if(a==="sexp"){const b=new Blob([JSON.stringify(S)],{type:"application/json"}),u=URL.createObjectURL(b),l=document.createElement("a");l.href=u;l.download="backup-noleggio-"+ymd(new Date())+".json";l.click();return}
  if(a==="sdemo"){if(!S.items.length||confirm("Sostituisco i dati attuali con quelli di esempio?")){demo();closeSheet();render()}return}
  if(a==="sreset"){if(confirm("Cancellare TUTTI i dati?")&&confirm("Sicuro? Non si può annullare.")){S={biz:S.biz,items:[],custs:[],rents:[]};save();closeSheet();render()}return}
});
function closeMenu(){$("#menu").hidden=true}
const ICO={"mnt":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.7 6.3a4 4 0 0 0 5 5l-8.4 8.4a2.1 2.1 0 0 1-3-3z\"/><path d=\"M14.7 6.3L17 4l3 3-2.3 2.3\"/></svg>","home": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 11l9-7 9 7\"/><path d=\"M5 10v10h5v-6h4v6h5V10\"/></svg>", "avail": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-4-4\"/></svg>", "rentals": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2z\"/><path d=\"M9 8h6M9 12h6\"/></svg>", "req": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 13l2-8h12l2 8\"/><path d=\"M4 13v6h16v-6h-5a3 3 0 0 1-6 0z\"/></svg>", "cal": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/></svg>", "lis": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12V4h8l10 10-8 8z\"/><circle cx=\"7.5\" cy=\"8.5\" r=\"1.5\"/></svg>", "bikes": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"6\" cy=\"16\" r=\"4\"/><circle cx=\"18\" cy=\"16\" r=\"4\"/><path d=\"M6 16l4-8h5l3 8M10 8l4 8M9 5h3\"/></svg>", "cust": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c.5-4 3.2-6 6.5-6s6 2 6.5 6\"/><path d=\"M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3.3 2.5 3.5 6\"/></svg>", "money": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 6.5A6.5 6.5 0 1 0 17 17.5\"/><path d=\"M4 10.5h9M4 13.5h9\"/></svg>", "more": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"5\" r=\"1.3\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"19\" r=\"1.3\" fill=\"currentColor\"/></svg>", "set": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>", "cloud": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z\"/></svg>"};
function openMenu(){const M=[["cal","Calendario","cal"],["lis","Listino bici e accessori","lis"],["bikes","Inventario bici e accessori","bikes"],["mnt","Manutenzione bici a noleggio","mnt"],["cust","Clienti","cust"],["money","Incassi","money"],["set","Impostazioni","set"],["cloud","Account e modulo clienti","cloud"]].map(m=>[ICO[m[0]],m[1],m[2]]);
  $("#mn").innerHTML=(document.body.classList.contains("pc")?M.filter(m=>m[2]==="set"||m[2]==="cloud"):M).map(m=>`<button data-m="${m[2]}"><i>${m[0]}</i>${m[1]}</button>`).join("");$("#menu").hidden=false}
$("#menu").addEventListener("click",e=>{const b=e.target.closest("button[data-m]");closeMenu();if(!b)return;const m=b.dataset.m;
  if(m==="set")return settings();if(m==="cloud")return account();setTab(m)});
$("#nav").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.t==="more"){$("#menu").hidden?openMenu():closeMenu();return}setTab(b.dataset.t)});
$("#gear").onclick=settings;
$("#fab").onclick=()=>{if(tab==="home"){defAv();av.sel={};rentForm(null)}else if(tab==="avail")rentForm(null);else if(tab==="rentals")rentForm(null);else if(tab==="bikes")itemForm("_new");else if(tab==="cust")custForm("_new")};
if(!localStorage.getItem(KEY)&&!/nodemo/.test(location.search)){/* primo avvio: vuoto */}
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
window.__demo=()=>{demo();render()};window.__bk={noteCust:(ids,v,t)=>{S.custs.forEach(c=>{if(ids.includes(c.id)&&!(c.noT>t)){c.notes=v;c.noT=t}});save();if($("#ov").hidden)render();return true},renCust:(ids,n,t)=>{S.custs.forEach(c=>{if(ids.includes(c.id)){c.name=n;if(t)c.phone=t}});save();if($("#ov").hidden)render();return true},delCust:id=>{S.custs=S.custs.filter(x=>x.id!==id);save();if($("#ov").hidden)render();return true},daysOf,dayP,priceOf,items:()=>S.items,get:()=>S,addReq,pub:pubData,apply:applyCloud,refresh:()=>render(),persist:save,hasData:()=>S.items.length>0||S.rents.length>0};
window.dispatchEvent(new Event("bk-ready"));
setTab("home");
/* tiene aggiornati i ritardi se la pagina resta aperta */
setInterval(()=>{if(tab==="home"&&$("#ov").hidden&&!document.hidden){const y=window.scrollY;render();window.scrollTo(0,y)}},60000);
})();
