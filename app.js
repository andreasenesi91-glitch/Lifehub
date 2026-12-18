const $=s=>document.querySelector(s);
const mem={dl:[],sp:[],ex:[],mem:[],lists:[]};
const COL={dl:"deadlines",sp:"shopping",ex:"expenses",mem:"members",lists:"explists"};
let dbh=null,tab="dl";
const eur=n=>n.toLocaleString("it-IT",{style:"currency",currency:"EUR"});
function toast(m){const t=$("#toast");t.textContent=m;t.style.display="block";setTimeout(()=>t.style.display="none",2500)}
function h(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function btn(txt,cls,fn){const b=h("button",cls,txt);b.type="button";b.onclick=fn;return b}
function lsLoad(k){try{return JSON.parse(localStorage.getItem("cio_"+k))||[]}catch(e){return[]}}
function lsSave(k){try{localStorage.setItem("cio_"+k,JSON.stringify(mem[k]))}catch(e){}}
const SRC={dl:[],pdl:[],ppu:[]};
function pdocs(k){return dbh&&meId?dbh.collection("data/users/"+meId+"/lists/"+(k==="sp"?"purchases":"deadlines")):null}
function lsSavePu(){try{localStorage.setItem("cio_ppu",JSON.stringify(SRC.ppu))}catch(e){}}
function mergeDl(){mem.dl=SRC.dl.concat(SRC.pdl)}
function lsSaveP(){try{localStorage.setItem("cio_pdl",JSON.stringify(SRC.pdl))}catch(e){}}
async function save(k,o){
  if(!o.id)o.id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  if(k==="sp"&&o.l==="a"){
    const c=pdocs("sp");
    if(c){try{await c.doc(o.id).set(o)}catch(e){toast("Salvataggio non riuscito")}}
    else{const i=SRC.ppu.findIndex(x=>x.id===o.id);if(i<0)SRC.ppu.push(o);else SRC.ppu[i]=o;lsSavePu();render()}
    return}
  if(k==="dl"&&dbh&&o.vis==="me"){
    const c=pdocs();
    if(c){try{await c.doc(o.id).set(o)}catch(e){toast("Salvataggio non riuscito")}}
    else{const i=SRC.pdl.findIndex(x=>x.id===o.id);if(i<0)SRC.pdl.push(o);else SRC.pdl[i]=o;lsSaveP();mergeDl();render()}
    return}
  if(dbh){try{await dbh.collection(COL[k]).doc(o.id).set(o)}catch(e){toast("Salvataggio non riuscito")}}
  else{const i=mem[k].findIndex(x=>x.id===o.id);if(i<0)mem[k].push(o);else mem[k][i]=o;lsSave(k);render()}
}
async function del(k,id){
  if(k==="sp"&&SRC.ppu.some(x=>x.id===id)){const c=pdocs("sp");
    if(c){try{await c.doc(id).delete()}catch(e){toast("Eliminazione non riuscita")}}
    else{SRC.ppu=SRC.ppu.filter(x=>x.id!==id);lsSavePu();render()}
    return}
  if(k==="dl"&&dbh){
    const it=mem.dl.find(x=>x.id===id);
    if(it&&it.vis==="me"){
      const c=pdocs();
      if(c){try{await c.doc(id).delete()}catch(e){toast("Eliminazione non riuscita")}}
      else{SRC.pdl=SRC.pdl.filter(x=>x.id!==id);lsSaveP();mergeDl();render()}
      return}}
  if(dbh){try{await dbh.collection(COL[k]).doc(id).delete()}catch(e){toast("Eliminazione non riuscita")}}
  else{mem[k]=mem[k].filter(x=>x.id!==id);lsSave(k);render()}
}
function days(d){const t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(d+"T00:00:00")-t)/864e5)}
function shift(d,r){const x=new Date(d+"T12:00:00"),dd=x.getDate();if(r==="m"||r==="3m"||r==="6m"){x.setDate(1);x.setMonth(x.getMonth()+(r==="m"?1:r==="3m"?3:6));x.setDate(Math.min(dd,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))}else if(r==="d")x.setDate(x.getDate()+1);else if(r==="w")x.setDate(x.getDate()+7);else if(r==="2w")x.setDate(x.getDate()+14);else x.setFullYear(x.getFullYear()+1);return x.toISOString().slice(0,10)}
function nextOcc(d,r){let n=shift(d,r);const t=iso(new Date());for(let i=0;i<800&&n<t;i++)n=shift(n,r);return n}
const postedNow=new Set();
function hasCost(x){return x&&x.type==="scad"&&x.amt>0&&x.by&&x.vis!=="me"&&x.xn!==true}
function postExp(x){const k=x.id+"_"+x.date;if(postedNow.has(k))return;postedNow.add(k);
  save("ex",{id:"auto_"+x.id+"_"+x.date,text:x.title,amt:x.amt,by:x.by,mode:x.xm==="full"?"full":"eq",who:x.xm==="full"?x.xw:"",list:x.xl||"main",ts:new Date(x.date+"T12:00:00").getTime(),auto:true})}
function cleanPost(x){if(hasCost(x)&&x.posted!==x.date){postExp(x);return{...x,posted:x.date}}return x}
function autoExp(){const t=iso(new Date());mem.dl.forEach(x=>{if(x.rep&&x.date&&x.date<=t&&(x.sk||[]).includes(x.date)){save("dl",{...x,date:shift(x.date,x.rep),sk:x.sk.filter(z=>z!==x.date)});return}if(hasCost(x)&&x.date&&x.date<=t&&x.posted!==x.date&&!postedNow.has(x.id+"_"+x.date)){const y=cleanPost(x);save("dl",y)}})}
const REPS=[["","No"],["d","Ogni giorno"],["w","Ogni settimana"],["2w","Ogni 2 settimane"],["m","Ogni mese"],["3m","Ogni 3 mesi"],["6m","Ogni 6 mesi"],["y","Ogni anno"]];
function fmtD(d){return new Date(d+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"})}

function ed(x){if(!x.date)return"";if(x.type!=="ric")return x.date;const t=iso(new Date());let d=x.date;while(d<t)d=shift(d,"y");return d}
const near=x=>{const n=dnum(x);return n===null||n<=7};
function dnum(x){const d=ed(x);return d?days(d):null}
function cmp(a,b){const p=ed(a)||"9999",q=ed(b)||"9999";return p<q?-1:p>q?1:(a.time||"")<(b.time||"")?-1:1}
const EM=[
 [/bollett|fattur|utenz|\btari\b|\bimu\b|tass[ae]/,"🧾"],
 [/\bauto\b|macchin|bollo|revision|tagliand|gomm|benzin|\bmoto\b|scooter/,"🚗"],
 [/assicur|polizz/,"🛡️"],
 [/affitt|mutuo|condomini|\bcasa\b/,"🏠"],
 [/dentist|denti/,"🦷"],
 [/farmac|medicin|vaccin/,"💊"],
 [/medic|dottor|visit|ospedal|analisi|prelievo|oculist|fisioterap/,"🩺"],
 [/veterinar|\bcane\b|\bgatto\b/,"🐾"],
 [/compleann/,"🎂"],
 [/nozze|matrimon|anniversar/,"💍"],
 [/palestra|allenament|corsa|nuoto|yoga|sport|calcio|padel|tennis/,"🏋️"],
 [/scuola|universit|lezion|compiti|corso/,"📚"],
 [/riunion|lavoro|colloqu|ufficio/,"💼"],
 [/internet|wifi|fibra|telefon|cellul|\bsim\b/,"📱"],
 [/spesa|supermerc/,"🛒"],
 [/albero|natale/,"🎄"],
 [/pulizi|lavatric|asciugatric|bucato|stirare|aspirapolvere|spazzatur|pattumiera/,"🧺"],
 [/parrucch|barbier|estetist|unghie/,"💇"],
 [/viagg|\bvolo\b|aere|vacanz|hotel|treno/,"✈️"],
 [/cena|ristorant|pranzo|aperitivo/,"🍽️"],
 [/regalo/,"🎁"],
 [/banca|prestito|\brata\b|\b730\b|dichiarazion|commercialist/,"🏦"]
];
const EF={scad:"⏰",app:"🗓️",att:"✅",ric:"🎉",alt:"✨"};
function emo(x){
  const t=((x.title||"")+" "+(x.cat||"")).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  for(const [re,e] of EM)if(re.test(t))return e;
  return EF[x.type||"scad"]}
const RL={d:"ogni giorno",w:"ogni settimana","2w":"ogni 2 settimane",m:"ogni mese","3m":"ogni 3 mesi","6m":"ogni 6 mesi",y:"ogni anno"};
function meta(x){
  const d=ed(x),p=[(x.vis==="me"?"🔒 ":"")+(x.type==="att"?"Attività":x.cat||"Scadenza")];
  if(x.who)p.push((x.rot?"🔄 ":"")+x.who);if(x.scope)p.push(x.scope);
  if(d)p.push(fmtD(d));
  if(x.time)p.push(x.time);
  if(x.amt>0)p.push("💶 "+eur(x.amt)+(x.by?" · paga "+x.by:""));
  if(x.place)p.push(x.place);
  if(x.note)p.push("con note");
  if(x.type==="ric")p.push("ogni anno");else if(x.rep){p.push(RL[x.rep]||"si ripete");if(x.n>1)p.push("rata "+(x.n-(x.left==null?x.n:x.left)+1)+" di "+x.n)}
  return p.join(" · ")}
function badge(x){const n=dnum(x);if(n===null)return null;
  const late=x.type==="att"||x.type==="alt"?"In ritardo":x.type==="app"?"Passato":"Scaduta da "+(-n)+" g";
  return h("span","bad"+(n<0?" late":n<=7?" soon":""),n<0?late:n===0?"Oggi":n===1?"Domani":"Tra "+n+" g")}
function renderRt(){const c=$("#rt");if(!c)return;const R=mem.dl.filter(x=>x.type==="scad"&&x.rep&&(x.n>1||x.rata)&&!x.done).sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  c.hidden=!R.length;const b=$("#rt-b");b.textContent="";
  R.forEach(x=>{const FIN=x.n>1,left=FIN?(x.left==null?x.n:x.left):0,paid=FIN?x.n-left:0,r=h("div","row go"),m=h("div","m");r.onclick=()=>openForm("scad",x);
    m.append(h("div","t",x.title),h("div","sub",(FIN?"Rata "+(paid+1)+" di "+x.n:"Rata "+(RL[x.rep]||"").toLowerCase()+" · senza fine")+" · prossima "+fmtD(x.date)+(x.amt>0?" · "+eur(x.amt)+(FIN?" a rata · restano "+eur(x.amt*left):" a rata"):"")));
    if(FIN){const bar=h("div");bar.style.cssText="height:8px;border-radius:6px;background:rgba(128,128,128,.25);margin-top:8px;overflow:hidden";const u=h("div");u.style.cssText="height:100%;border-radius:6px;background:#7cc4a4;width:"+Math.round(paid/x.n*100)+"%";bar.append(u);m.append(bar)}
    r.append(h("span","em","🧾"),m);b.append(r)})}
function renderDl(){
  try{renderRt()}catch(e){}
  const box=$("#dl");box.textContent="";
  $("#dl-h").textContent=selDay?"Del "+fmtD(selDay):"Tutto in programma";$("#dl-all").hidden=!selDay;
  const src=selDay?mem.dl.filter(x=>ed(x)===selDay):mem.dl;
  const act=src.filter(x=>!x.done).sort(cmp),fin=src.filter(x=>x.done);
  const open=x=>()=>openForm(x.type||"scad",x);
  if(!act.length)box.append(h("div","empty","Niente in programma."));
  act.forEach(x=>{
    const r=h("div","row go"),m=h("div","m");r.onclick=open(x);
    m.append(h("div","t",x.title),h("div","sub",meta(x)));
    if(x.type!=="ric")r.append(btn("✓","chk",ev=>{ev.stopPropagation();x=cleanPost(x);x.rep&&!(x.n&&(x.left==null?x.n:x.left)<=1)?save("dl",{...x,date:x.n?shift(x.date,x.rep):nextOcc(x.date,x.rep),...(x.n?{left:(x.left==null?x.n:x.left)-1}:{}),...(x.rot&&x.rot.length>1?{who:x.rot[(x.rot.indexOf(x.who)+1)%x.rot.length]}:{})}):save("dl",{...x,done:true})}));
    r.append(h("span","em",emo(x)),m);const b=badge(x);if(b)r.append(b);
    box.append(r)});
  if(fin.length){box.append(h("div","sub","Completate"));fin.forEach(x=>{
    const r=h("div","row go done"),m=h("div","m");r.onclick=open(x);m.append(h("div","t",x.title));
    r.append(h("span","em",emo(x)),m,btn("↺","ghost",ev=>{ev.stopPropagation();save("dl",{...x,done:false})}),btn("✕","ghost",ev=>{ev.stopPropagation();del("dl",x.id)}));box.append(r)})}
}
const SC=[
 {n:"Surgelati",e:"🧊",re:/\b(?:surgelat|gelat|ghiacci|bastoncin)/},
 {n:"Latticini",e:"🥛",re:/\b(?:latte|formagg|mozzarell|yogurt|burro|panna\b|parmigian|grana|ricott|mascarpon|uov|provol|scamorz|pecorin|gorgonzol|stracchin|philadelph|kefir|besciamell)/},
 {n:"Alcolici",e:"🍷",re:/\b(?:birra|vino|prosecco|spritz|liquor|amaro|grappa|whisky|vodka|gin\b|rum\b|aperol|campari|limoncello|champagne|brandy|cocktail|negroni|sambuca|lambrusco|chianti|bollicine|alcol)/},
 {n:"Bevande",e:"🥤",re:/\b(?:acqua|succo|coca|aranciata|bibita|tisana|gazzosa|limonata|energy|sciroppo|cola\b|chinotto|te\b|camomill|spremut)/},
 {n:"Frutta e verdura",e:"🥬",re:/\b(?:mel[ae]\b|melanzan|per[ae]\b|banan|aranc|limon|fragol|uva\b|kiwi|pesch|frutta|verdur|insalat|pomodor|zucchin|patat[ae]\b|carot|cipoll|aglio|spinac|broccol|cavol|peperon|fung|sedano|basilic|prezzemol|lattug|rucola|finocch|zucca|cetriol|ananas|mandarin|clementin|melon|anguria|cocomer|avocado|asparag|carciof|porr)/},
 {n:"Carne e pesce",e:"🥩",re:/\b(?:carne|pollo|manzo|maiale|salsicc|prosciutt|salame|bresaola|mortadell|pesce|salmon|tonno|gamber|merluzz|vitell|tacchin|hamburger|wurstel|speck|pancett|bistecc|macinat|cotolett|polpett|orata|branzin|calamar|cozze|vongol|baccal|affettat|arrost)/},
 {n:"Pane e forno",e:"🍞",re:/\b(?:pane\b|panin|pizza|focacc|grissin|cracker|fette biscottate|brioche|cornett|piadin|tarall|bagel|toast|pancarr|panettone|pandoro)/},
 {n:"Dispensa",e:"🍝",re:/\b(?:pasta|riso|farina|zuccher|sale\b|olio|aceto|sugo|passata|pelati|legum|ceci|fagiol|lenticch|biscott|cereali|marmellat|nutella|miele|caffe|spezie|pesto|maionese|ketchup|senape|cioccolat|merendin|snack|patatin|conserv|brodo|dado|lievito|noci|mandorl|nocciol|pistacch|spaghett|penne|fusilli|gnocchi|polenta|couscous|orzo|farro|muesli)/},
 {n:"Igiene casa",e:"🧽",re:/\b(?:detersiv|detergent|sgrassat|ammorbident|candeggin|spugn|sacchett|sacchi|lavastovigli|pastiglie|tovagliol|alluminio|pellicola|bucato|batterie|lampadin|scottex|carta (?:forno|casa|cucina)|disinfett|anticalcare|scopa|straccio|pulizia|piatti|pavimenti|swiffer|spray)/},
 {n:"Igiene personale",e:"🧴",re:/\b(?:sapone|shampoo|bagnoschiuma|docciaschiuma|dentifric|spazzolin|deodorant|rasoi|assorbent|pannolin|balsamo|cotone|fazzolett|crema|struccant|cotton fioc|filo interdentale|collutorio|igienic|profumo|trucco|burrocacao|schiuma da barba)/},
 {n:"Animali",e:"🐾",re:/\b(?:crocchett|lettiera|cane|gatto|cani|gatti)/}
];
const SX={n:"Altro",e:"🛍️"};
const SO=["Frutta e verdura","Latticini","Carne e pesce","Dispensa","Igiene personale","Igiene casa","Alcolici","Pane e forno","Bevande","Surgelati","Animali","Altro"].map(n=>[...SC,SX].find(c=>c.n===n));
function scat(t){const n=(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();for(const c of SC)if(c.re.test(n))return c;return SX}
let spMode="cat";try{if(localStorage.getItem("cio_spmode")==="az")spMode="az"}catch(e){}
const nkey=t=>(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const memoId=t=>"m_"+nkey(t).replace(/ /g,"_").slice(0,60);
const memoCat=t=>{const m=mem.sp.find(z=>z.memo&&z.id===memoId(t));return m?m.cat:""};
const icat=x=>{const n=x.cat||memoCat(x.text);return(n&&SO.find(c=>c.n===n))||scat(x.text)};
let spEd=null;
function spEdit(x){
  spEd=x;editing=null;const f=$("#f-new");f.textContent="";
  $("#fm-h").textContent="Modifica articolo";$("#back").textContent="Chiudi";
  const l1=h("label","fl"),i=h("input");i.name="t";i.value=x.text;i.maxLength=80;i.required=true;i.autocomplete="off";l1.append(h("span",null,"Nome"),i);
  const l2=h("label","fl"),s=h("select");s.name="c";
  [["","Automatica ("+scat(x.text).n+")"],...SO.map(c=>[c.n,c.e+" "+c.n])].forEach(v=>{const o=h("option",null,v[1]);o.value=v[0];s.append(o)});s.value=x.cat||memoCat(x.text)||"";
  l2.append(h("span",null,"Categoria"),s);
  const b=h("button","btn","Salva");b.type="submit";f.append(l1,l2,b);
  $("#menu-w").hidden=true;$("#fm").hidden=false;$("#ov").hidden=false}
function spRow(x,pre){
  const r=h("div","row"+(x.done?" done":""));
  r.onclick=()=>save("sp",{...x,done:!x.done});
  r.append(h("span","chk",x.done?"✓":""),h("div","m t",(pre?icat(x).e+" ":"")+x.text),btn("✎","ghost",ev=>{ev.stopPropagation();spEdit(x)}),btn("✕","ghost",ev=>{ev.stopPropagation();del("sp",x.id)}));
  return r}
let spL="s";try{if(localStorage.getItem("cio_spl")==="a")spL="a"}catch(e){}
const spIn=()=>spL==="a"?SRC.ppu:mem.sp.filter(x=>x.l!=="a"&&!x.memo);
function renderSp(){
  const SPL=spIn(),box=$("#sp");box.textContent="";
  document.querySelectorAll("#sp-l button").forEach(b=>b.classList.toggle("on",b.dataset.l===spL));
  $("#sp-h").textContent=spL==="a"?"🔒 Acquisti (solo tu)":"Da comprare";$("#sp-seg").style.display=spL==="a"?"none":"";
  $("#sp-t").placeholder=spL==="a"?"Cosa devi acquistare? (anche più voci con la virgola)":"Aggiungi (anche più voci con la virgola)";
  document.querySelectorAll("#sp-seg button").forEach(b=>b.classList.toggle("on",b.dataset.m===spMode));
  const left=SPL.filter(x=>!x.done).length;
  $("#sp-n").textContent=SPL.length?(left?left+" da prendere":"Tutto preso ✓"):"";
  if(!SPL.length)box.append(h("div","empty","La lista è vuota. Aggiungi qualcosa qui sopra."));
  if(spL==="a"){[...SPL].sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(a.ts||0)-(b.ts||0)).forEach(x=>box.append(spRow(x)))}
  else if(spMode==="az"){
    [...SPL].sort((a,b)=>(a.done?1:0)-(b.done?1:0)||a.text.localeCompare(b.text,"it",{sensitivity:"base"})).forEach(x=>box.append(spRow(x,true)));
  }else{
    const gs=new Map(SO.map(c=>[c,[]]));
    SPL.forEach(x=>gs.get(icat(x)).push(x));
    gs.forEach((arr,c)=>{
      if(!arr.length)return;
      arr.sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(a.ts||0)-(b.ts||0));
      box.append(h("div","gh",c.e+" "+c.n));
      arr.forEach(x=>box.append(spRow(x)))});
  }
  $("#clr").hidden=!SPL.some(x=>x.done);
  $("#sp-b").style.display=SPL.length?"flex":"none";
}
let PPL=[];
let meName="",meId=null,meDoc=null,meSuggest="",whoShown=false;try{meName=localStorage.getItem("cio_me")||""}catch(e){}
const nm=n=>n===meName?"te":n;
function setMe(n){
  n=(n||"").trim();if(!n)return;
  meName=n;try{localStorage.setItem("cio_me",n)}catch(e){}
  if(meDoc)meDoc.set({name:n}).catch(()=>{});
  if(dbh&&meId)dbh.collection("people").doc(meId).set({id:meId,name:n}).catch(()=>{});
  if(!allNames().includes(n))save("mem",{name:n,list:"main"});
  $("#who").hidden=true;toast("Ciao "+n);render()}
function openWho(){
  const l=$("#who-l");l.textContent="";
  allNames().forEach(n=>{const b=h("button","mi"),ic=h("span","ic",(n[0]||"?").toUpperCase());
    b.type="button";ic.style.fontWeight="800";ic.style.fontSize="18px";
    b.append(ic,h("span",null,"Sono "+n));b.onclick=()=>setMe(n);l.append(b)});
  $("#who-n").value=meSuggest;$("#who").hidden=false}
function maybeAsk(){if(!meName&&!whoShown){whoShown=true;openWho()}}
$("#who-x").onclick=()=>{$("#who").hidden=true};
$("#who-f").onsubmit=e=>{e.preventDefault();setMe($("#who-n").value)};
$("#me-ch").onclick=openWho;
let curL="main";try{curL=localStorage.getItem("cio_curlist")||"main"}catch(e){}
const inL=x=>(x.list||"main")===curL;
const exs=()=>mem.ex.filter(inL),mbs=()=>mem.mem.filter(inL);
function names(){const s=new Set(mbs().map(m=>m.name));exs().forEach(e=>{s.add(e.by);if(e.who)s.add(e.who)});return[...s]}
function allNames(){const s=new Set(mem.mem.map(m=>m.name));mem.ex.forEach(e=>{s.add(e.by);if(e.who)s.add(e.who)});return[...s]}
function syncEx(){
  const ns=names(),pay=$("#ex-p"),old=pay.value;pay.textContent="";
  ns.forEach(n=>{const o=h("option",null,n);o.value=n;pay.append(o)});
  if(old&&ns.includes(old))pay.value=old;else if(meName&&ns.includes(meName))pay.value=meName;
  const others=ns.filter(n=>n!==pay.value),m=$("#ex-m"),om=m.value||"eq";m.textContent="";
  [["eq",ns.length===2?"A metà (50/50)":"In parti uguali tra tutti"],["full",others.length===1?"Tutto a carico di "+others[0]:"Tutto a carico di un'altra persona"]].forEach(([v,t])=>{const o=h("option",null,t);o.value=v;m.append(o)});
  m.value=om;
  const w=$("#ex-w"),ow=w.value;w.textContent="";
  others.forEach(n=>{const o=h("option",null,n);o.value=n;w.append(o)});
  if(others.includes(ow))w.value=ow;
  $("#ex-wl").hidden=!(m.value==="full"&&others.length>1);
}
function calc(l){
  const inl=x=>(x.list||"main")===l,E=mem.ex.filter(inl),M=mem.mem.filter(inl);
  const set=new Set(M.map(m=>m.name));E.forEach(e=>{set.add(e.by);if(e.who)set.add(e.who)});
  const ns=[...set],b={},pd={};ns.forEach(n=>{b[n]=0;pd[n]=0});
  E.forEach(e=>{b[e.by]+=e.amt;if(!e.settle)pd[e.by]+=e.amt;
    if(e.mode==="full")b[e.who]-=e.amt;else ns.forEach(n=>b[n]-=e.amt/ns.length)});
  const tot=E.filter(e=>!e.settle).reduce((a,e)=>a+e.amt,0);
  const cr=ns.filter(n=>b[n]>0.005).map(n=>[n,b[n]]).sort((a,c)=>c[1]-a[1]),db=ns.filter(n=>b[n]<-0.005).map(n=>[n,-b[n]]).sort((a,c)=>c[1]-a[1]);
  const debts=[];let i=0,j=0;
  while(i<db.length&&j<cr.length){const p=Math.min(db[i][1],cr[j][1]);debts.push({from:db[i][0],to:cr[j][0],amt:p});
    db[i][1]-=p;cr[j][1]-=p;if(db[i][1]<0.005)i++;if(cr[j][1]<0.005)j++}
  return{ns,E,pd,tot,debts}}
function renderExHome(){
  const box=$("#ex-lists");box.textContent="";
  lists().forEach(l=>{
    const c=calc(l.id),n=c.E.filter(e=>!e.settle).length,card=h("div","card lcard go"),r=h("div","row"),m=h("div","m");
    card.onclick=()=>openList(l.id);
    m.append(h("div","t",l.name),
      h("div","sub",c.ns.length+(c.ns.length===1?" persona":" persone")+" · "+n+(n===1?" spesa":" spese")+" · "+eur(c.tot)),
      h("div","sub acc",!c.E.length?"Nessuna spesa":c.debts.length?(c.debts[0].from===meName?"Tu devi":c.debts[0].from+" deve")+" pagare "+eur(c.debts[0].amt)+" a "+nm(c.debts[0].to)+(c.debts.length>1?" e altri "+(c.debts.length-1):""):"Tutto in pari ✓"));
    r.append(h("span","em",lemo(l.name)),m,h("span","sub","›"));card.append(r);box.append(card)})}
let exPer="m";try{exPer=localStorage.getItem("cio_exper")||"m"}catch(e){}
function statsBox(c){
  const box=h("div","stx"),now=new Date(),ym=d=>d.getFullYear()*12+d.getMonth(),cy=ym(now);
  const E=c.E.filter(e=>!e.settle&&e.ts),inP=e=>{if(exPer==="t")return true;const d=ym(new Date(e.ts));return exPer==="m"?d===cy:d===cy-1};
  const P=E.filter(inP),ns=c.ns,pd={},sh={};ns.forEach(n=>{pd[n]=0;sh[n]=0});let tot=0;
  P.forEach(e=>{tot+=e.amt;pd[e.by]=(pd[e.by]||0)+e.amt;if(e.mode==="full")sh[e.who]=(sh[e.who]||0)+e.amt;else ns.forEach(n=>sh[n]+=e.amt/ns.length)});
  if(!P.length){box.append(h("div","empty","Nessuna spesa in questo periodo."));return box}
  {const t=h("div","sub","Totale speso: ");t.append(h("b",null,eur(tot)));box.append(t)}
  const mx=Math.max(...ns.map(n=>pd[n]),1);
  ns.forEach(n=>{const r=h("div","pb"),top=h("div","pt2"),bar=h("div","bar"),f=h("i");f.style.width=Math.max(pd[n]/mx*100,pd[n]>0?4:0)+"%";bar.append(f);
    const diff=pd[n]-sh[n];
    top.append(h("span",null,(n===meName?n+" (tu)":n)),h("b",null,eur(pd[n])+" · "+Math.round(tot?pd[n]/tot*100:0)+"%"));
    r.append(top,bar,h("div","sub",(Math.abs(diff)<0.005?"Ha pagato la sua quota":diff>0?"Ha anticipato "+eur(diff)+" in più della sua quota":"Gli mancano "+eur(-diff)+" per la sua quota")));box.append(r)});
  const M=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);M.push({k:ym(d),l:d.toLocaleDateString("it-IT",{month:"short"}).replace(".",""),v:0})}
  E.forEach(e=>{const m=M.find(x=>x.k===ym(new Date(e.ts)));if(m)m.v+=e.amt});
  const mm=Math.max(...M.map(x=>x.v),1);
  box.append(h("div","gh","Mese per mese"));
  const g=h("div","mch");M.forEach(m=>{const c1=h("div","mc"+(m.k===cy?" now":"")),b=h("i");b.style.height=Math.max(m.v/mm*100,m.v>0?5:0)+"%";c1.append(h("small",null,m.v?String(Math.round(m.v)):""),b,h("span",null,m.l));g.append(c1)});
  box.append(g);return box}
function upcoming(){const t=iso(new Date()),out=[];
  mem.dl.forEach(x=>{if(!hasCost(x)||x.done||!x.date||(x.xl||"main")!==curL)return;
    const lim=iso(new Date(Date.now()+400*864e5)),sk=x.sk||[];let d=x.date,left=x.n>1?(x.left==null?x.n:x.left):(x.rep?24:1),k=x.n>1?x.n-left+1:0,i=0,g=0;
    while(i<left&&g++<80){
      if(!sk.includes(d)){if(!(g===1&&x.posted===d))out.push({d,t:x.title,a:x.amt,by:x.by,id:x.id,rep:!!x.rep,rata:x.n>1?"Rata "+(k+i)+" di "+x.n:(x.rata?"Rata":(x.rep?"Ripetuta":""))});i++}
      if(!x.rep)break;d=shift(d,x.rep);if(d>lim)break}});
  return out.sort((a,b)=>a.d.localeCompare(b.d)||a.t.localeCompare(b.t))}
function skipRata(u){const x=mem.dl.find(y=>y.id===u.id);if(!x)return;
  if(!confirm("Saltare «"+u.t+"» del "+fmtD(u.d)+"? Non verrà messa tra le spese."))return;
  if(u.d===x.date){save("dl",{...x,date:shift(x.date,x.rep)})}else{save("dl",{...x,sk:[...(x.sk||[]),u.d]})}
  toast("Saltata");renderEx()}
function renderUp(){const b=$("#exu");if(!b)return;b.textContent="";const U=upcoming();
  if(!U.length){b.append(h("div","sub","Nessuna spesa in arrivo per questa lista. Qui compaiono le rate e le scadenze con un costo."));return}
  let tot=0,cm="",hd=null,ms=0;const fin=()=>{if(hd)hd.lastChild.textContent=eur(ms)};
  U.forEach(u=>{tot+=u.a;const mk=u.d.slice(0,7);if(mk!==cm){fin();cm=mk;ms=0;const dt=new Date(+mk.slice(0,4),+mk.slice(5,7)-1,1),nm=dt.toLocaleDateString("it-IT",{month:"long",year:"numeric"});hd=h("div","gh");hd.style.cssText="display:flex;justify-content:space-between;margin:12px 0 2px;text-transform:capitalize";hd.append(h("span",null,nm),h("span",null,""));b.append(hd)}
    ms+=u.a;const r=h("div","row"),m=h("div","m");m.append(h("div","t",u.t),h("div","sub",fmtD(u.d)+" · paga "+u.by+(u.rata?" · "+u.rata:"")));
    const a=h("b",null,eur(u.a));a.style.marginLeft="auto";r.append(h("span","em","🗓️"),m,a);
    if(u.rep){const sb=h("button","ghost","Salta ");sb.append(h("em","pro","PRO"));sb.type="button";sb.style.cssText="margin-left:8px;padding:6px 10px;font-size:12px;min-height:0;width:auto";sb.onclick=()=>skipRata(u);r.append(sb)}
    b.append(r)});fin();
  b.append(h("div","sub","Totale in arrivo: "+eur(tot)))}
function budAmt(l){const d=mem.lists.find(x=>x.bud&&x.id==="bud_"+l);return d?d.amt:0}
function monthSpent(l){const n=new Date(),k=n.getFullYear()*12+n.getMonth();let t=0;mem.ex.forEach(e=>{if((e.list||"main")!==l||e.settle||!e.ts)return;const d=new Date(e.ts);if(d.getFullYear()*12+d.getMonth()===k)t+=e.amt});return t}
function monthIn(){const k=iso(new Date()).slice(0,7);return upcoming().filter(u=>u.d.slice(0,7)===k)}
let budEd=false;
function renderBud(){const c=$("#bud");if(!c)return;c.textContent="";
  const B=budAmt(curL),sp=monthSpent(curL),IN=monthIn(),inc=IN.reduce((t,u)=>t+u.a,0),pv=sp+inc,hd=h("b",null,"Budget del mese ");hd.append(h("em","pro","PRO"));c.append(hd);
  const form=(val)=>{const f=h("form"),i=h("input","h");i.inputMode="decimal";i.placeholder="Quanto vuoi spendere al mese? (€)";i.value=val||"";i.autocomplete="off";
    const b=h("button","btn","Salva budget");b.type="submit";f.style.marginTop="8px";f.append(i,b);
    f.onsubmit=ev=>{ev.preventDefault();let t=i.value.trim().replace(/\s/g,"");if(t.includes(",")&&t.includes("."))t=t.replace(/\./g,"");const a=Math.round(parseFloat(t.replace(",","."))*100)/100;
      if(!(a>0)){toast("Scrivi un importo");return}
      budEd=false;save("lists",{id:"bud_"+curL,bud:true,amt:a,name:"",ts:0});toast("Budget salvato")};return f};
  c.style.borderLeft="";
  if(!B){c.append(h("div","sub","Fissa quanto vuoi spendere al mese in questa lista. Conto le spese già fatte e quelle in arrivo (rate, scadenze). Gli avvisi li gestisci in Impostazioni › Notifiche."),form(""));return}
  const p=pv/B,pc=Math.round(p*100),col=p>=1?"#D64545":p>=.8?"#F08A24":"#3FA66B";c.style.borderLeft="6px solid "+col;
  const big=h("div",null,pc+"%");big.style.cssText="font-size:40px;font-weight:800;line-height:1.1;margin-top:8px;color:"+col;
  const bar=h("div","bar"),f1=h("i"),f2=h("i"),w1=Math.min(sp/B*100,100),w2=Math.max(Math.min(pv/B*100,100)-w1,0);
  bar.style.cssText="margin:10px 0 8px;display:flex;overflow:hidden";
  f1.style.cssText="display:block;height:100%;flex:none;background:"+col+";width:"+w1+"%";
  f2.style.cssText="display:block;height:100%;flex:none;width:"+w2+"%;background:repeating-linear-gradient(135deg,"+col+" 0 5px,transparent 5px 10px);opacity:.55";
  bar.append(f1,f2);
  const t=h("div","sub");t.append("Speso ",h("b",null,eur(sp)),document.createTextNode(" · In arrivo "),h("b",null,eur(inc)),document.createTextNode(" · Budget "+eur(B)));
  const m=h("div","sub");m.style.cssText="color:"+col+";font-weight:700;margin-top:4px";
  m.textContent=p>=1?"Con le spese in arrivo superi il budget di "+eur(pv-B):p>=.8?"Attenzione: ti restano solo "+eur(B-pv)+" dopo le spese in arrivo":"Ti restano "+eur(B-pv)+" dopo le spese in arrivo";
  c.append(big,bar,t,m);
  if(IN.length){const g=h("div","gh","In arrivo questo mese");c.append(g);
    IN.forEach(u=>{const r=h("div","row"),mm=h("div","m");mm.append(h("div","t",u.t),h("div","sub",fmtD(u.d)+(u.rata?" · "+u.rata:"")));const a=h("b",null,eur(u.a));a.style.marginLeft="auto";r.append(h("span","em","🗓️"),mm,a);c.append(r)})}
  else c.append(h("div","sub","Nessuna spesa in arrivo questo mese."));
  const row=h("div");row.style.cssText="display:flex;gap:8px;margin-top:10px";
  row.append(btn(budEd?"Chiudi":"Modifica","btn sec",()=>{budEd=!budEd;renderBud()}),btn("Rimuovi","btn sec dng",()=>{del("lists","bud_"+curL);budEd=false;toast("Budget rimosso")}));
  c.append(row);if(budEd)c.append(form(String(B)));const nt=h("div","sub","🔔 Avvisi all'80% e al superamento: li gestisci in Impostazioni › Notifiche.");nt.style.cssText="margin-top:10px;font-size:13px";c.append(nt)}
function budCheck(add){const B=budAmt(curL);if(!B)return"";const a=monthSpent(curL)+monthIn().reduce((t,u)=>t+u.a,0),b=a+add;
  return a<B&&b>=B?"⚠️ Spesa registrata: con le spese in arrivo superi il budget":a<B*.8&&b>=B*.8?"Spesa registrata: sei all'80% del budget (con le spese in arrivo)":""}
function renderEx(){
  try{renderBud()}catch(e){}
  try{renderUp()}catch(e){}
  const mb=$("#mem");mb.textContent="";
  if(!mbs().length)mb.append(h("div","sub","Aggiungi chi partecipa alle spese (te compreso)."));
  mbs().forEach(m=>{const c=h("span","chip",m.name+(m.name===meName?" (tu)":""));c.append(btn("✕","ghost",()=>del("mem",m.id)));mb.append(c)});
  $("#me-l").textContent=meName?"Tu sei "+meName:"Non hai ancora scelto chi sei";$("#me-ch").textContent=meName?"Cambia":"Scegli";
  syncEx();
  const c=calc(curL),ns=c.ns,bal=$("#bal");bal.textContent="";
  if(ns.length<2||!c.E.length){
    bal.append(h("div","empty",ns.length<2?"Servono almeno due persone per dividere le spese.":"Ancora nessuna spesa registrata."));
    bal.append(btn(ns.length<2?"Aggiungi le persone":"Aggiungi una spesa","btn f",()=>setExTab(ns.length<2?"ppl":"add")))}
  else{
    if(!c.debts.length)bal.append(h("div","empty","Tutto in pari."));
    c.debts.forEach(d=>{
      const r=h("div","row"),m=h("div","m t");
      m.append(h("b",null,d.from===meName?"Tu":d.from),document.createTextNode(d.from===meName?" devi pagare ":" deve pagare "),h("b",null,eur(d.amt)),document.createTextNode(" a "),h("b",null,nm(d.to)));
      const sb=btn("Saldato","sal",()=>{
        if(sb.dataset.c!=="1"){sb.dataset.c="1";sb.textContent="Conferma";setTimeout(()=>{sb.dataset.c="";sb.textContent="Saldato"},3500);return}
        save("ex",{text:"Saldo",amt:Math.round(d.amt*100)/100,by:d.from,mode:"full",who:d.to,settle:true,list:curL,ts:Date.now()});toast("Saldo registrato")});
      r.append(h("span","em","💸"),m,sb);bal.append(r)});
    bal.append((()=>{const g=h("div","gh","Chi paga quanto ");g.append(h("em","pro","PRO"));return g})());
    const sg=h("div","seg stp");[["m","Questo mese"],["p","Mese scorso"],["t","Tutto"]].forEach(([k,t])=>{const b=h("button",exPer===k?"on":"",t);b.type="button";b.onclick=()=>{exPer=k;try{localStorage.setItem("cio_exper",k)}catch(e){}renderEx()};sg.append(b)});
    bal.append(sg,statsBox(c));
  }
  const L=$("#exl");L.textContent="";
  if(!c.E.length)L.append(h("div","empty","Nessuna spesa registrata."));
  [...c.E].sort((a,b)=>(b.ts||0)-(a.ts||0)).forEach(e=>{const r=h("div","row go"),m=h("div","m");r.onclick=()=>startEdit(e);
    const dt=new Date(e.ts).toLocaleDateString("it-IT");
    if(e.settle){m.append(h("div","t","Saldo: "+(e.by===meName?"tu hai":e.by+" ha")+" pagato "+nm(e.who)),h("div","sub","Debito saldato · "+dt));r.append(h("span","em","💸"),m,h("b",null,eur(e.amt)))}
    else{const how=e.mode==="full"?"tutto a carico di "+nm(e.who):(ns.length===2?"a metà":"in parti uguali");
      m.append(h("div","t",e.text),h("div","sub","Pagato da "+nm(e.by)+" · "+how+" · "+dt));r.append(m,h("b",null,eur(e.amt)))}
    L.append(r)});
}
const TT={dl:"Calendario",sp:"Lista della spesa",ex:"Spese condivise",st:"Impostazioni"};
let selDay=null,cm=new Date();cm.setDate(1);
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function renderCal(){
  const c=$("#cal");c.textContent="";
  const hd=h("div","hd");
  hd.append(btn("‹","ghost",()=>{cm.setMonth(cm.getMonth()-1);renderCal()}),h("b",null,cm.toLocaleDateString("it-IT",{month:"long",year:"numeric"})),btn("›","ghost",()=>{cm.setMonth(cm.getMonth()+1);renderCal()}));
  c.append(hd);
  const g=h("div","cg");"LMMGVSD".split("").forEach(w=>g.append(h("span","wd",w)));
  const off=(cm.getDay()+6)%7,n=new Date(cm.getFullYear(),cm.getMonth()+1,0).getDate(),td=iso(new Date());
  for(let i=0;i<off;i++)g.append(h("span"));
  for(let d=1;d<=n;d++){const k=iso(new Date(cm.getFullYear(),cm.getMonth(),d)),has=mem.dl.some(x=>ed(x)===k&&!x.done);
    const b=h("button","dy"+(k===td?" td":"")+(k===selDay?" sel":"")+(has?" has":""),d);b.type="button";
    b.onclick=()=>{selDay=selDay===k?null:k;renderCal();renderDl()};g.append(b)}
  c.append(g);
}
const TY={
 scad:{n:"Scadenza",s:"Assicurazione, bollette, bollo, revisione",ph:"Cosa scade? (es. Assicurazione auto)",ic:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'},
 app:{n:"Appuntamento",s:"Medico, dentista, impegni con ora e luogo",ph:"Che appuntamento? (es. Dentista)",ic:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>'},
 att:{n:"Attività",s:"Faccende e cose da fare in casa",ph:"Cosa c'è da fare? (es. Svuotare asciugatrice)",ic:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'},
 alt:{n:"Altro",s:"Tutto il resto, con i tuoi campi",ph:"Che attività? (es. Palestra)",ic:'<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>'},
 rata:{n:"Rata",s:"Pagamento a rate: telefono, finanziamento, elettrodomestico",ph:"Che rata? (es. Rata telefono)",ic:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h4"/>'},
 ric:{n:"Ricorrenza",s:"Compleanni e anniversari, ogni anno",ph:"Quale ricorrenza? (es. Compleanno di Anna)",ic:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>'}
};
let cur="scad";
function closeSheet(){$("#ov").hidden=true}
function openSheet(){
  const m=$("#menu");m.textContent="";
  Object.keys(TY).forEach(k=>{const b=h("button","mi"),ic=h("span","ic"),tx=h("span");
    b.type="button";ic.innerHTML='<svg viewBox="0 0 24 24">'+TY[k].ic+'</svg>';
    tx.append(h("b",null,TY[k].n),h("small",null,TY[k].s));b.append(ic,tx);b.onclick=()=>openForm(k);m.append(b)});
  $("#menu-w").hidden=false;$("#fm").hidden=true;$("#ov").hidden=false}
let editing=null;
function openForm(k,x){
  if(x&&x.rata&&k==="scad")k="rata";const R=k==="rata";
  spEd=null;cur=k;editing=x||null;const f=$("#f-new");f.textContent="";
  $("#fm-h").textContent=(x?"Modifica ":"")+TY[k].n;$("#back").textContent=x?"Chiudi":"‹ Indietro";
  const g=(n,d)=>x&&x[n]!=null?x[n]:d;
  const add=(lab,el,cls)=>{const d=h("label","fl"+(cls?" "+cls:""));d.append(h("span",null,lab),el);f.append(d);return el};
  const ctl=(tag,name,o)=>{const e=document.createElement(tag);e.name=name;Object.assign(e,o||{});return e};
  const opt=(sel,list,val)=>{list.forEach(v=>{const o=h("option",null,Array.isArray(v)?v[1]:v);o.value=Array.isArray(v)?v[0]:v;sel.append(o)});
    if(val&&![...sel.options].some(o=>o.value===val)){const o=h("option",null,val);o.value=val;sel.append(o)}
    if(val!=null)sel.value=val;return sel};
  add("Titolo",ctl("input","title",{type:"text",required:true,maxLength:80,placeholder:TY[k].ph,value:g("title","")}),"wide");
  add("Data",ctl("input","date",{type:"date",required:true,value:g("date",selDay||iso(new Date()))}));
  const vis=add("Chi lo vede",opt(ctl("select","vis"),[["shared","👥 Tutti"],["me","🔒 Solo io"]],g("vis","shared")));
  vis.parentElement.firstChild.append(h("em","pro","PRO"));if(R)vis.parentElement.hidden=true;
  if(k==="scad"||R){
    if(!R)add("Categoria",opt(ctl("select","cat"),["Assicurazione","Bolletta","Bollo auto","Revisione","Affitto","Animali","Altro"],g("cat")));
    if(R){add("Ogni quanto",opt(ctl("select","rep"),REPS.filter(q=>q[0]),g("rep","m")));
      add("Quante rate in tutto (vuoto = finché non la elimini)",ctl("input","n",{type:"number",inputMode:"numeric",min:2,max:120,placeholder:"es. 4",value:g("n","")}))}
    else add("Si ripete",opt(ctl("select","rep"),REPS,g("rep","")));
    const ns=(()=>{const a=allNames().filter(Boolean);if(meName&&!a.includes(meName))a.unshift(meName);return a})(),pb=g("by",""),cs=add(R?"Importo di ogni rata €":"Costo € (facoltativo)",ctl("input","amt",{type:"text",required:R,inputMode:"decimal",placeholder:"es. 120,00",value:g("amt","")?String(g("amt","")).replace(".",","):""}));
    const bw=add("Chi paga",opt(ctl("select","by"),ns.length?ns:[meName||"Io"],pb||(meName&&ns.includes(meName)?meName:"")),"costL"),
      dv=add("Come si divide",ctl("select","xm"),"costL"),dw=add("A carico di",ctl("select","xw"),"costL");
    const fillD=()=>{const oth=[...bw.options].map(o=>o.value).filter(n=>n!==bw.value),om=dv.value||g("xm","eq");dv.textContent="";
      [["eq",ns.length===2?"A metà (50/50)":"In parti uguali tra tutti"],["full",oth.length===1?"Tutto a carico di "+oth[0]:"Tutto a carico di un'altra persona"]].forEach(([v,t])=>{const o=h("option",null,t);o.value=v;dv.append(o)});
      dv.value=om;const ow=dw.value||g("xw","");dw.textContent="";oth.forEach(n=>{const o=h("option",null,n);o.value=n;dw.append(o)});if(oth.includes(ow))dw.value=ow;
      dw.parentElement.hidden=!(dv.value==="full"&&oth.length>1)||costOff()};
    const costOff=()=>vis.value==="me"||!(parseFloat(String(cs.value).replace(",","."))>0),
      syncC=()=>{fillD();f.querySelectorAll(".costL").forEach(l=>{if(l!==dw.parentElement)l.hidden=costOff()});dw.parentElement.hidden=!(dv.value==="full"&&dw.options.length>1)||costOff()};
    cs.addEventListener("input",syncC);bw.addEventListener("change",syncC);dv.addEventListener("change",syncC);vis.addEventListener("change",syncC);
    const xa=add("Aggiungi alla lista spese in automatico",opt(ctl("select","xa"),[["si","Sì, quando arriva la scadenza"],["no","No, non aggiungere"]],g("xn",false)?"no":"si"),"costL"),
      xl=add("In quale lista va messa?",opt(ctl("select","xl"),lists().map(l=>[l.id,l.name]),g("xl","")||curL),"costL");
    const hc=h("div","sub",R?"A ogni data di rata, l'importo va in automatico nella lista spese che scegli.":"Quando arriva il giorno della scadenza, la spesa va in automatico nella sezione Spese.");hc.style.cssText="font-size:13px;margin:-4px 0 4px";hc.className="sub costL";f.append(hc);
    cs.parentElement.firstChild.append(h("em","pro","PRO"));xa.parentElement.firstChild.append(h("em","pro","PRO"));syncC();
  }
  if(k==="app"){
    add("Ora",ctl("input","time",{type:"time",required:true,value:g("time","")}));
    add("Luogo (facoltativo)",ctl("input","place",{type:"text",maxLength:60,value:g("place","")}),"wide");
    add("Si ripete",opt(ctl("select","rep"),REPS,g("rep","")));
  }
  if(k==="att"){
    add("Ora (facoltativa)",ctl("input","time",{type:"time",value:g("time","")}));
    const ws=add("Per chi",opt(ctl("select","who"),["Tutti",...allNames(),["__rot","🔄 A turno · PRO"]],x&&x.rot?"__rot":g("who")),"whoL");
    add("Si ripete",opt(ctl("select","rep"),REPS,g("rep","")));
    const rb=h("div","fl wide rotL"),all=allNames();rb.append(h("span",null,"Chi fa il turno e in che ordine"));
    const rw=h("div","rotw"),ord=x&&x.rot?[...x.rot.filter(n=>all.includes(n)),...all.filter(n=>!x.rot.includes(n))]:all;
    ord.forEach(n=>{const l=h("div","rotc"),lb=h("label",null),c=document.createElement("input");c.type="checkbox";c.name="rotp";c.value=n;c.checked=x&&x.rot?x.rot.includes(n):true;lb.append(c,h("span",null,n));
      const up=h("button","rotb","▲"),dn=h("button","rotb","▼");up.type=dn.type="button";
      up.onclick=()=>{const p=l.previousElementSibling;if(p)rw.insertBefore(l,p)};dn.onclick=()=>{const q=l.nextElementSibling;if(q)rw.insertBefore(q,l)};
      l.append(lb,up,dn);rw.append(l)});
    rb.append(rw);f.append(rb);
    const sr=()=>{rb.hidden=ws.value!=="__rot"||vis.value==="me"};ws.addEventListener("change",sr);vis.addEventListener("change",sr);sr();
  }
  if(k==="alt"){
    add("Etichetta",ctl("input","cat",{type:"text",maxLength:30,placeholder:"es. Palestra, Scuola",value:g("cat","")}));
    add("Ora (facoltativa)",ctl("input","time",{type:"time",value:g("time","")}));
    add("Si ripete",opt(ctl("select","rep"),REPS,g("rep","")));
    add("Per chi",opt(ctl("select","who"),["Tutti",...allNames()],g("who")),"whoL");
  }
  if(k!=="ric"){const AL=[["","Nessuna"],["0","All'ora esatta"],["10","10 minuti prima"],["60","1 ora prima"],["1440","1 giorno prima"],["2880","2 giorni prima"]];
    const al=add("Notifica per questo impegno",opt(ctl("select","al"),AL,g("al","")==null?"":String(g("al",""))),"wide");
    al.parentElement.firstChild.append(h("em","pro","PRO"));
    const hint=h("div","sub","Se non c'è un orario, l'avviso parte alle 9. Serve avere le notifiche attive.");hint.style.cssText="font-size:13px;margin:-4px 0 4px";f.append(hint)}
    const syncV=()=>f.querySelectorAll(".whoL").forEach(l=>l.hidden=vis.value==="me");vis.onchange=syncV;syncV();
  add("Note e appunti",ctl("textarea","note",{rows:4,maxLength:600,placeholder:"Scrivi qui quello che ti serve ricordare",value:g("note","")}),"wide");
  f.append(h("button","btn f",x?"Salva modifiche":"Aggiungi"));
  if(x){const d=h("button","btn f dng","Elimina");d.type="button";let c=false;
    d.onclick=()=>{if(!c){c=true;d.textContent="Tocca di nuovo per eliminare";return}del("dl",x.id);closeSheet();toast("Eliminato")};f.append(d)}
  $("#menu-w").hidden=true;$("#fm").hidden=false;$("#ov").hidden=false;
}
$("#f-new").onsubmit=e=>{e.preventDefault();
  if(spEd){const f=e.target,t=f.t.value.trim();if(t){const y={...spEd,text:t};if(f.c.value)y.cat=f.c.value;else delete y.cat;save("sp",y);const mid=memoId(t);if(nkey(t)){if(f.c.value)save("sp",{id:mid,memo:true,text:nkey(t),cat:f.c.value,done:true,ts:0});else if(mem.sp.some(z=>z.id===mid))del("sp",mid)}}spEd=null;closeSheet();return}
  const v=n=>{const c=e.target.elements[n];return c?c.value:""};
  const o={...(editing||{}),type:cur==="rata"?"scad":cur,title:v("title").trim(),date:v("date"),note:v("note").trim(),vis:v("vis")||"shared"};
  if(!editing)o.done=false;
  if(!o.title)return;
  if(cur==="scad"||cur==="rata"){const RT=cur==="rata";o.cat=RT?"Rata":v("cat");o.rep=v("rep");if(RT){o.rata=true;if(!(parseFloat(v("amt").replace(",","."))>0)){toast("Scrivi l'importo della rata");return}if(v("n").trim()!==""&&!(parseInt(v("n"))>=2)){toast("Le rate devono essere almeno 2");return}}else{delete o.rata}
    let t=v("amt").trim().replace(/\s/g,"");if(t.includes(",")&&t.includes("."))t=t.replace(/\./g,"");const a=parseFloat(t.replace(",","."));
    if(a>0&&o.vis!=="me"){o.amt=Math.round(a*100)/100;o.by=v("by");o.xm=v("xm")==="full"?"full":"eq";o.xw=o.xm==="full"?v("xw"):"";if(o.xm==="full"&&(!o.xw||o.xw===o.by)){toast("Servono almeno due persone");return}
      o.xl=v("xl")||curL;if(v("xa")==="no")o.xn=true;else delete o.xn}
    else{delete o.amt;delete o.by;delete o.xm;delete o.xw;delete o.xl;delete o.posted;delete o.xn}
    const nn=RT?parseInt(v("n")):0;if(o.rep&&nn>=2){if(!editing||o.n!==nn||o.left==null)o.left=nn;o.n=nn}else{delete o.n;delete o.left}}
  if(cur==="app"){o.cat="Appuntamento";o.time=v("time");o.place=v("place").trim();o.rep=v("rep")}
  if(cur==="att"){o.cat="Attività";o.time=v("time");o.who=v("who");o.rep=v("rep");
    if(o.who==="__rot"){const R=[...e.target.querySelectorAll("input[name=rotp]:checked")].map(c=>c.value);if(R.length<2){toast("Scegli almeno due persone per il turno");return}
      o.rot=R;o.who=editing&&editing.rot&&R.includes(editing.who)?editing.who:R[0];if(!o.rep)o.rep="w"}else delete o.rot}
  if(cur==="ric"){o.cat="Ricorrenza";o.rep="y"}
  if(cur==="alt"){o.cat=v("cat").trim()||"Altro";o.time=v("time");o.rep=v("rep");o.who=v("who")}
  {const al=v("al");if(al!==""){o.al=+al;o.alBy=meName||""}else{delete o.al;delete o.alBy}}
  delete o.scope;if(o.vis==="me"){delete o.who;delete o.rot}
  if(editing&&dbh&&(editing.vis||"shared")!==o.vis){del("dl",editing.id);o.id=null}
  save("dl",o);closeSheet();
  toast(dbh&&o.vis==="me"&&!meId?"Salvato solo su questo dispositivo":editing?"Salvato":"Aggiunto");
};
$("#back").onclick=()=>{if(spEd){spEd=null;closeSheet();return}if(editing){closeSheet();return}$("#menu-w").hidden=false;$("#fm").hidden=true};
$("#x").onclick=closeSheet;
$("#ov").onclick=e=>{if(e.target.id==="ov")closeSheet()};
$("#dl-all").onclick=()=>{selDay=null;renderCal();renderDl()};
function greet(){const o=new Date().getHours(),g=o<13?"Buongiorno":o<18?"Buon pomeriggio":"Buonasera";return g+(meName?", "+meName:"")}
function renderHome(){
  const a=mem.dl.filter(x=>!x.done),n=dnum;
  $("#n1").textContent=a.filter(x=>n(x)===0).length;
  $("#n2").textContent=a.filter(x=>n(x)>0&&n(x)<=7).length;
  $("#n3").textContent=mem.sp.filter(x=>!x.done&&x.l!=="a"&&!x.memo).length;
  $("#n4").textContent=a.filter(x=>n(x)!==null&&n(x)<0).length;
  const L=$("#hm-l");L.textContent="";
  const all=a.filter(near).sort(cmp),s=all.slice(0,3);
  if(!s.length)L.append(h("div","empty","Niente in arrivo."));
  s.forEach((x,i)=>{const d=n(x),r=h("div","row"),m=h("div","m");
    m.append(h("div","t",x.title),h("div","sub"+(d!==null&&d<0?" late":""),(d===null?"":d<0?"In ritardo · ":d===0?"Oggi · ":"Tra "+d+" g · ")+meta(x)));
    r.className+=" go"+(i?" pk":"");r.append(h("span","em",emo(x)),m);
    r.onclick=all.length>1?openDoor:()=>openForm(x.type||"scad",x);L.append(r)});
  L.classList.toggle("stk",all.length>1);
  if(all.length>1){const t=h("div","dh","Tocca per aprire · "+all.length+" impegni");L.append(t)}
}
function doorAnim(on){
  const d=$("#door");if(!d)return;
  let i=document.getElementById("dint");
  if(on){
    if(!i){i=document.createElement("div");i.id="dint";const p=d.parentNode;if(getComputedStyle(p).position==="static")p.style.position="relative";p.insertBefore(i,d)}
    i.style.cssText="left:"+d.offsetLeft+"px;top:"+d.offsetTop+"px;width:"+d.offsetWidth+"px;height:"+d.offsetHeight+"px";
    requestAnimationFrame(()=>{i.classList.add("on");d.classList.add("open")});
    document.documentElement.classList.add("dopen")}
  else{d.classList.remove("open");document.documentElement.classList.remove("dopen");if(i){i.classList.remove("on");setTimeout(()=>i.remove(),600)}}}
function openDoor(){
  if(document.getElementById("dsh"))return;
  doorAnim(true);
  setTimeout(buildDoor,330)}
function buildDoor(){
  const old=document.getElementById("dsh");if(old)old.remove();
  const a=mem.dl.filter(x=>!x.done&&near(x)).sort(cmp),o=h("div",""),p=h("div","dsp");o.id="dsh";
  const close=()=>{o.classList.remove("in");doorAnim(false);setTimeout(()=>o.remove(),220)};
  o.onclick=e=>{if(e.target===o)close()};
  const hd=h("div","dsh-h"),x=btn("✕","ghost",close);hd.append(h("b",null,"In arrivo"),x);p.append(hd);
  const L=h("div","dsl");
  a.forEach(it=>{const d=dnum(it),r=h("div","row go"),m=h("div","m");
    m.append(h("div","t",it.title),h("div","sub"+(d!==null&&d<0?" late":""),(d===null?"":d<0?"In ritardo · ":d===0?"Oggi · ":"Tra "+d+" g · ")+meta(it)));
    r.append(h("span","em",emo(it)),m);r.onclick=()=>{close();openForm(it.type||"scad",it)};L.append(r)});
  p.append(L);
  const c=btn("Apri il calendario","btn",()=>{close();go("dl")});c.style.cssText="width:100%;margin-top:10px";p.append(c);
  o.append(p);document.body.append(o);requestAnimationFrame(()=>o.classList.add("in"))}
document.addEventListener("click",e=>{if($("#s-hm").classList.contains("on")&&(e.target.closest("#door")||e.target.closest("#hm-l"))&&!e.target.closest("#hm-l .row")){if(mem.dl.some(x=>!x.done&&near(x)))openDoor()}});
function hiName(){const e=$("#hi-n");if(e)e.textContent=meName||""}
function fitHome(){const s=$("#s-hm"),lw=$("#lawn");if(s)s.style.zoom="";if(lw)lw.style.height=""}
window.addEventListener("resize",fitHome);window.addEventListener("orientationchange",fitHome);
function render(){try{autoExp()}catch(e){}hiName();if(typeof renderSt==="function")renderSt();renderHome();fitHome();renderCal();renderDl();renderSp();renderLists();renderEx()}

function go(t){tab=t;window.scrollTo(0,0);
  document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.t===t));
  document.querySelectorAll("section").forEach(s=>s.classList.toggle("on",s.id==="s-"+t));fitHome()}
$("#nav").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="add")openSheet();else go(b.dataset.t)};
document.querySelectorAll(".tile").forEach(t=>t.onclick=()=>go(t.dataset.go));
$("#f-sp").onsubmit=e=>{e.preventDefault();const inp=$("#sp-t");
  inp.value.split(/[,\n]/).map(t=>t.trim()).filter(Boolean).forEach((t,i)=>save("sp",{text:t.slice(0,80),done:false,ts:Date.now()+i,...(spL==="a"?{l:"a"}:{})}));
  inp.value="";inp.focus()};
$("#clr").onclick=()=>spIn().filter(x=>x.done).forEach(x=>del("sp",x.id));
let caT=null;
$("#clrall").onclick=function(){
  if(this.dataset.c!=="1"){this.dataset.c="1";this.textContent="Tocca ancora per confermare";clearTimeout(caT);
    caT=setTimeout(()=>{this.dataset.c="";this.textContent="Elimina lista"},4000);return}
  clearTimeout(caT);this.dataset.c="";this.textContent="Elimina lista";
  spIn().forEach(x=>del("sp",x.id));toast("Lista eliminata")};
$("#sp-l").onclick=e=>{const b=e.target.closest("button");if(!b)return;spL=b.dataset.l;try{localStorage.setItem("cio_spl",spL)}catch(x){}renderSp()};
$("#sp-seg").onclick=e=>{const b=e.target.closest("button");if(!b)return;spMode=b.dataset.m;try{localStorage.setItem("cio_spmode",spMode)}catch(x){}renderSp()};
$("#f-mem").onsubmit=e=>{e.preventDefault();const n=$("#mem-n").value.trim();if(n&&!mbs().some(m=>m.name===n))save("mem",{name:n,list:curL});e.target.reset()};
let newL=0,ldT=null,inList=false;
function lists(){return[{id:"main",name:"Spese casa"},...[...mem.lists].filter(x=>!x.bud).sort((a,b)=>(a.ts||0)-(b.ts||0))]}
function lemo(n){const t=(n||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();for(const [re,e] of EM)if(re.test(t))return e;return"🧾"}
function syncLset(){$("#lset").hidden=!(exTab==="ppl"&&curL!=="main")}
function setList(id){
  if(exEd)resetExForm();
  curL=id;try{localStorage.setItem("cio_curlist",curL)}catch(e){}
  render()}
function openList(id){inList=true;setList(id);setExTab("bal")}
function showExView(){$("#ex-home").hidden=inList;$("#ex-list").hidden=!inList}
function renderLists(){
  if(!lists().some(l=>l.id===curL)&&Date.now()-newL>8000)curL="main";
  const cur=lists().find(l=>l.id===curL),r=$("#ren-n");
  if(cur){$("#ex-name").textContent=lemo(cur.name)+" "+cur.name;if(document.activeElement!==r)r.value=cur.name}
  showExView();syncLset();renderExHome()}
$("#ex-add").onclick=()=>{const n=$("#nl");n.hidden=!n.hidden;if(!n.hidden)$("#nl-n").focus()};
$("#ex-back").onclick=()=>{if(exEd)resetExForm();inList=false;render();window.scrollTo(0,0)};
$("#f-list").onsubmit=e=>{e.preventDefault();
  const n=$("#nl-n").value.trim();if(!n)return;
  const o={id:"l"+Date.now().toString(36),name:n,ts:Date.now()},prev=mem.mem.filter(x=>!x.list||x.list==="main").map(m=>m.name);
  save("lists",o);prev.forEach(nm=>save("mem",{name:nm,list:o.id}));
  $("#nl-n").value="";$("#nl").hidden=true;newL=Date.now();openList(o.id);setExTab("ppl");toast("Lista creata")};
$("#f-ren").onsubmit=e=>{e.preventDefault();
  const l=mem.lists.find(x=>x.id===curL),n=$("#ren-n").value.trim();
  if(l&&n){save("lists",{...l,name:n});toast("Lista rinominata")}};
$("#ls-del").onclick=function(){
  if(curL==="main")return;
  if(this.dataset.c!=="1"){this.dataset.c="1";this.textContent="Tocca ancora: cancella anche le spese";clearTimeout(ldT);
    ldT=setTimeout(()=>{this.dataset.c="";this.textContent="Elimina lista"},4000);return}
  clearTimeout(ldT);this.dataset.c="";this.textContent="Elimina lista";
  const id=curL;
  mem.ex.filter(x=>x.list===id).forEach(x=>del("ex",x.id));
  mem.mem.filter(x=>x.list===id).forEach(x=>del("mem",x.id));
  mem.lists.filter(x=>x.bud&&x.id==="bud_"+id).forEach(x=>del("lists",x.id));del("lists",id);inList=false;setList("main");toast("Lista eliminata")};
let exTab="bal",exEd=null;
function setExTab(p){if(p!=="add"&&exEd)resetExForm();exTab=p;document.querySelectorAll("#ex-seg button").forEach(b=>b.classList.toggle("on",b.dataset.p===p));
  document.querySelectorAll("#s-ex .xp").forEach(c=>c.hidden=c.dataset.p!==p);syncLset();window.scrollTo(0,0)}
$("#ex-seg").onclick=e=>{const b=e.target.closest("button");if(b)setExTab(b.dataset.p)};
$("#ex-p").onchange=syncEx;$("#ex-m").onchange=syncEx;
$("#f-ex").onsubmit=e=>{e.preventDefault();
  let t=$("#ex-a").value.trim().replace(/\s/g,"");if(t.includes(",")&&t.includes("."))t=t.replace(/\./g,"");
  const a=parseFloat(t.replace(",",".")),by=$("#ex-p").value,mode=$("#ex-m").value,who=$("#ex-w").value;
  if(!(a>0)||!by){toast("Controlla importo e chi ha pagato");return}
  if(mode==="full"&&(!who||who===by)){toast("Servono almeno due persone");return}
  const o={text:$("#ex-t").value.trim(),amt:Math.round(a*100)/100,by,mode,who:mode==="full"?who:""};
  if(exEd){save("ex",{...exEd,...o});resetExForm();setExTab("hist");toast("Spesa aggiornata");return}
  const bw=budCheck(o.amt);save("ex",{...o,list:curL,ts:Date.now()});
  e.target.reset();$("#ex-p").value=by;syncEx();toast(bw||"Spesa registrata")};
function resetExForm(){
  $("#f-ex").reset();exEd=null;$("#ex-h").textContent="Nuova spesa";$("#ex-sub").textContent="Registra spesa";
  $("#ex-cx").hidden=true;$("#ex-del").hidden=true;syncEx()}
function startEdit(e){
  setExTab("add");exEd=e;
  $("#ex-h").textContent="Modifica spesa";$("#ex-sub").textContent="Salva modifiche";
  $("#ex-cx").hidden=false;$("#ex-del").hidden=false;
  $("#ex-t").value=e.text;$("#ex-a").value=String(e.amt).replace(".",",");
  $("#ex-p").value=e.by;syncEx();
  $("#ex-m").value=e.mode==="full"?"full":"eq";syncEx();
  if(e.mode==="full")$("#ex-w").value=e.who}
$("#ex-cx").onclick=()=>{resetExForm();setExTab("hist")};
let exDT=null;
$("#ex-del").onclick=function(){
  if(!exEd)return;
  if(this.dataset.c!=="1"){this.dataset.c="1";this.textContent="Tocca ancora per eliminare";clearTimeout(exDT);
    exDT=setTimeout(()=>{this.dataset.c="";this.textContent="Elimina spesa"},3500);return}
  clearTimeout(exDT);this.dataset.c="";this.textContent="Elimina spesa";
  del("ex",exEd.id);resetExForm();setExTab("hist");toast("Spesa eliminata")};

function renderSt(){
  const A=window.__app;if(A){$("#gp-name").textContent=A.gname;$("#bell-n").textContent=A.gname||"Casa";$("#bell2-n").textContent=A.gname||"Casa";{const w=Math.max(...(A.gname||"Casa").split(/\s+/).map(x=>x.length));$("#bell2-n").style.fontSize=w>11?"7.5px":w>9?"8.5px":""}$("#gp-name").hidden=true;$("#gp-f").hidden=false;if(document.activeElement!==$("#gp-in"))$("#gp-in").value=A.gname||"";$("#gp-code").textContent=A.gid;$("#st-mail").textContent=A.email||"";
  const L=$("#gp-ppl");L.textContent="";
  const ids=A.members&&A.members.length?A.members:PPL.map(x=>x.id);
  if(!ids.length)L.append(h("div","sub","Nessuno ha ancora scelto il nome."));
  ids.forEach((id,k)=>{const x=PPL.find(p=>p.id===id),nm=x&&x.name||"Nome non ancora scelto";
    const r=h("div","prf"),i=h("div","big",((x&&x.name||"?")[0]||"?").toUpperCase()),m=h("div","m");
    i.style.cssText="width:36px;height:36px;font-size:16px";
    m.append(h("b",null,nm+(id===meId?" (tu)":"")+(k===0?" \u00b7 amministratore":"")));
    r.style.marginTop="8px";r.append(i,m);
    if(A.admin&&id!==meId){const b=btn("Rimuovi","sal",()=>{
      if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="Conferma";setTimeout(()=>{b.dataset.c="";b.textContent="Rimuovi"},3500);return}
      A.remove(id).then(()=>toast("Persona rimossa")).catch(()=>toast("Rimozione non riuscita"))});r.append(b)}
    L.append(r)})}
  const n=meName||"";
  $("#st-ini").textContent=(n[0]||"?").toUpperCase();$("#st-name").textContent=n||"Nessun nome";
  $("#st-sub").textContent=n?"Il tuo nome nell'app":"Tocca Cambia per scegliere";
  const t=theme();document.querySelectorAll("#st-th button").forEach(b=>b.classList.toggle("on",b.dataset.v===t));
}
function skin(){return"casa"}
function applySkin(s){$("#skin").media="all"}
function theme(){try{return localStorage.getItem("cio_theme")||"auto"}catch(e){return"auto"}}
const SR=[7.6,7.1,6.4,6.7,6.0,5.6,5.8,6.3,6.9,7.4,6.8,7.4],SS=[17.1,17.7,18.3,20.0,20.5,21.0,21.0,20.5,19.7,18.8,17.0,16.7];
function autoDark(){const d=new Date(),h=d.getHours()+d.getMinutes()/60,m=d.getMonth();return h<SR[m]||h>=SS[m]+.3}
function applyTheme(t){const r=document.documentElement;if(t==="light"||t==="dark")r.dataset.theme=t;else r.dataset.theme=autoDark()?"dark":"light"}
setInterval(()=>{if(theme()==="auto")applyTheme("auto")},60000);
applyTheme(theme());
window.addEventListener("lh-group",()=>renderSt());
$("#av").onclick=()=>{go("st");stOpen(null);renderSt()};
function stOpen(g){const s=$("#s-st");if(g)s.dataset.open=g;else delete s.dataset.open;window.scrollTo(0,0)}
window.__stOpen=stOpen;
$("#st-menu").onclick=e=>{const b=e.target.closest(".smr");if(b)stOpen(b.dataset.g)};
$("#st-back").onclick=()=>{if($("#s-st").dataset.open)stOpen(null);else go("hm")};
$("#gp-copy").onclick=async()=>{try{await navigator.clipboard.writeText(window.__app.gid);toast("Codice copiato")}catch(e){toast("Tieni premuto sul codice per copiarlo")}};
$("#gp-share").onclick=async()=>{const A=window.__app;if(!A)return;const t="Entra nel mio gruppo su Life Hub: apri "+location.origin+location.pathname+", registrati e scegli \"Ho un codice\". Codice: "+A.gid;
  try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);toast("Invito copiato")}}catch(e){}};
$("#gp-f").onsubmit=e=>{e.preventDefault();const A=window.__app,n=$("#gp-in").value.trim();if(!A||!n)return;A.rename(n).then(()=>toast("Nome della casa salvato")).catch(e=>toast("Non riuscito: "+((e&&(e.code||e.message))||e)))};
$("#st-out").onclick=()=>{if(window.__app)window.__app.signOut()};
$("#st-del").onclick=()=>{$("#st-delf").hidden=false;$("#st-del").hidden=true;$("#st-delpw").focus()};
$("#st-delx").onclick=()=>{$("#st-delf").hidden=true;$("#st-del").hidden=false;$("#st-delpw").value="";$("#st-delerr").textContent=""};
$("#st-delf").onsubmit=async e=>{e.preventDefault();const A=window.__app,er=$("#st-delerr"),pw=$("#st-delpw").value;er.textContent="";
  if(!A||!A.deleteAccount){er.textContent="Non disponibile ora.";return}if(!pw){er.textContent="Scrivi la password.";return}
  if(!confirm("Eliminare davvero l'account e i dati? Non si può annullare."))return;
  er.style.color="";er.textContent="Elimino…";
  try{await A.deleteAccount(pw)}catch(x){const c=(x&&x.code)||"";er.textContent=/invalid-credential|wrong-password/.test(c)?"Password non corretta.":/network/.test(c)?"Nessuna connessione. Riprova.":"Non sono riuscito a eliminare ("+(c||"errore")+"). Riprova."}};
$("#st-ch").onclick=openWho;
$("#st-th").onclick=e=>{const b=e.target.closest("button");if(!b)return;try{localStorage.setItem("cio_theme",b.dataset.v)}catch(x){}applyTheme(b.dataset.v);renderSt()};
$("#st-dl").onclick=async()=>{
  try{const d=await claude.use("downloads");if(!d){toast("Download non disponibile qui");return}
    const o={esportato:new Date().toISOString(),scadenze:mem.dl,spesa:mem.sp,liste_spese:mem.lists,persone:mem.mem,spese:mem.ex};
    await d.save({filename:"life-hub.json",data:JSON.stringify(o,null,2)});toast("Copia salvata")}
  catch(e){toast("Download annullato")}};
let wpT=null;
$("#st-wipe").onclick=function(){
  if(this.dataset.c!=="1"){this.dataset.c="1";this.textContent="Tocca ancora per confermare";clearTimeout(wpT);
    wpT=setTimeout(()=>{this.dataset.c="";this.textContent="Cancella i dati salvati su questo dispositivo"},4000);return}
  clearTimeout(wpT);this.dataset.c="";this.textContent="Cancella i dati salvati su questo dispositivo";
  try{Object.keys(localStorage).filter(k=>k.startsWith("cio_")&&k!=="cio_theme"&&k!=="cio_skin"&&k!=="cio_me").forEach(k=>localStorage.removeItem(k))}catch(e){}
  if(!dbh){Object.keys(COL).forEach(k=>mem[k]=[]);SRC.dl=[];SRC.pdl=[];SRC.ppu=[];render()}
  toast("Dati del dispositivo cancellati")};

Object.keys(COL).forEach(k=>mem[k]=lsLoad(k));try{SRC.ppu=JSON.parse(localStorage.getItem("cio_ppu"))||[]}catch(e){}
render();
setExTab("bal");
$("#mode").textContent="Dati salvati solo su questo dispositivo.";
$("#date").textContent=new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"});
(async()=>{
  try{
    await window.__ready;
    const db=window.claude?await claude.use("db"):null;
    if(!db){maybeAsk();return}
    dbh=db;
    try{
      const u=await claude.use("user");
      if(u){const me=await u.me();meId=me.id;meSuggest=(me.name||"").split(" ")[0];
        if(meId){meDoc=db.doc("data/users/"+meId+"/profile");
          const snap=await meDoc.get(),saved=snap.exists&&snap.data().name;
          if(saved){meName=saved;try{localStorage.setItem("cio_me",saved)}catch(e){}}
          else if(meName)meDoc.set({name:meName}).catch(()=>{})}}
    }catch(e){}
    if(meId&&meName)db.collection("people").doc(meId).set({id:meId,name:meName}).catch(()=>{});
    db.collection("people").onSnapshot(s=>{PPL=s.docs.map(d=>d.data());renderSt()},()=>{});
    if(meId){pdocs().onSnapshot(s=>{SRC.pdl=s.docs.map(d=>({...d.data(),vis:"me"}));mergeDl();render()},()=>{})}
    else{try{SRC.pdl=JSON.parse(localStorage.getItem("cio_pdl"))||[]}catch(e){}}
    if(meId){try{pdocs("sp").onSnapshot(s=>{SRC.ppu=s.docs.map(d=>({...d.data(),l:"a"}));render()},()=>{})}catch(e){}}
    else{try{SRC.ppu=JSON.parse(localStorage.getItem("cio_ppu"))||[]}catch(e){}}
    let first=true,firstM=true;
    Object.keys(COL).forEach(k=>db.collection(COL[k]).onSnapshot(s=>{
      if(k==="dl"){SRC.dl=s.docs.map(d=>({...d.data()}));mergeDl()}else mem[k]=s.docs.map(d=>({...d.data()}));
      if(k==="sp"&&meId)mem.sp.filter(x=>x.l==="a").forEach(x=>{pdocs("sp").doc(x.id).set(x).then(()=>dbh.collection(COL.sp).doc(x.id).delete()).catch(()=>{})});
      if(first){first=false;$("#mode").textContent="Condivisi con il gruppo «"+((window.__app||{}).gname||"")+"»."}
      if(k==="mem"&&firstM){firstM=false;setTimeout(maybeAsk,300)}
      render()},()=>{}));
  }catch(e){}
})();
try{if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js")}catch(e){}

(()=>{const sh=$("#sheet");let y0=null,dy=0;
  sh.addEventListener("touchstart",e=>{y0=null;if(sh.scrollTop>0||e.target.closest("input,select,textarea"))return;y0=e.touches[0].clientY;dy=0;sh.style.transition="none"},{passive:true});
  sh.addEventListener("touchmove",e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0){sh.style.transform="translateY("+dy+"px)";if(e.cancelable&&dy>8)e.preventDefault()}else{dy=0;sh.style.transform=""}},{passive:false});
  sh.addEventListener("touchend",()=>{if(y0==null)return;y0=null;sh.style.transition="transform .2s";if(dy>110){sh.style.transform="translateY(100%)";setTimeout(()=>{closeSheet();sh.style.transform="";sh.style.transition=""},180)}else{sh.style.transform="";setTimeout(()=>{sh.style.transition=""},220)}dy=0});
})();
