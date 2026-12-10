/* Life Hub - Info casa (Wi-Fi, codici, numeri utili) */
(function(){
const Q=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SUG=["Wi-Fi nome","Wi-Fi password","Codice allarme","Codice cancello","Idraulico","Amministratore","Emergenze"];
const SEC=/password|codice|pin|chiave/i;
let items=[];try{const j=JSON.parse(localStorage.getItem("cio_info")||"[]");if(Array.isArray(j))items=j}catch(e){}
let db=null,editing=null,shown={};
function persist(){
  const j=JSON.stringify(items);try{localStorage.setItem("cio_info",j)}catch(e){}
  if(db)db.collection("info").doc("all").set({json:j,ts:Date.now()}).catch(()=>{});
  render()}
function say(t){try{toast(t)}catch(e){}}
function render(){
  const c=Q("#ci");if(!c)return;
  const ed=editing;
  let h='<b>Info casa</b><div class="sub" style="font-size:14px;line-height:1.45;margin-top:4px">Cose utili che servono a tutti: Wi-Fi, codici, numeri. Le vedono tutte le persone della casa. Non scrivere dati di carte o documenti.</div><div id="ci-l">';
  if(!items.length)h+='<div class="empty">Ancora niente. Aggiungi la password del Wi-Fi!</div>';
  items.forEach(it=>{const sec=SEC.test(it.l),vis=!sec||shown[it.id];
    h+='<div class="row ci-r" data-id="'+it.id+'"><div class="m"><div class="sub">'+esc(it.l)+'</div><div class="t ci-v">'+(vis?esc(it.v):"••••••••")+'</div></div>'+
      (sec?'<button type="button" class="ghost ci-eye" data-id="'+it.id+'" aria-label="Mostra o nascondi">'+(vis?"🙈":"👁️")+'</button>':'')+
      '<button type="button" class="ghost ci-cp" data-id="'+it.id+'" aria-label="Copia">📋</button>'+
      '<button type="button" class="ghost ci-ed" data-id="'+it.id+'" aria-label="Modifica">✏️</button></div>'});
  h+='</div><form id="ci-f" style="margin-top:12px"><b style="font-size:15px">'+(ed?"Modifica":"Aggiungi")+'</b>'+
    '<div class="ci-sg">'+SUG.map(s=>'<button type="button" class="ci-s">'+esc(s)+'</button>').join("")+'</div>'+
    '<input class="h" id="ci-l-in" placeholder="Cosa (es. Wi-Fi password)" maxlength="40" required autocomplete="off" value="'+esc(ed?ed.l:"")+'">'+
    '<input class="h" id="ci-v-in" placeholder="Valore" maxlength="120" required autocomplete="off" value="'+esc(ed?ed.v:"")+'" style="margin-top:8px">'+
    '<button class="btn" style="margin-top:8px">'+(ed?"Salva":"Aggiungi")+'</button>'+
    (ed?'<button type="button" class="btn sec" id="ci-cx" style="margin-top:8px;width:100%">Annulla</button><button type="button" class="btn sec dng" id="ci-del" style="margin-top:8px;width:100%">Elimina</button>':'')+'</form>';
  c.innerHTML=h}
document.addEventListener("click",async e=>{
  const c=Q("#ci");if(!c||!c.contains(e.target))return;
  const t=e.target.closest("button");if(!t)return;
  const id=t.dataset.id,it=items.find(x=>x.id===id);
  if(t.classList.contains("ci-s")){Q("#ci-l-in").value=t.textContent;Q("#ci-v-in").focus();return}
  if(t.classList.contains("ci-eye")){shown[id]=!shown[id];render();return}
  if(t.classList.contains("ci-cp")&&it){try{await navigator.clipboard.writeText(it.v);say("Copiato")}catch(x){say("Tieni premuto sul valore per copiarlo")}return}
  if(t.classList.contains("ci-ed")&&it){editing=it;render();Q("#ci-l-in").scrollIntoView({block:"center"});return}
  if(t.id==="ci-cx"){editing=null;render();return}
  if(t.id==="ci-del"&&editing){
    if(t.dataset.c!=="1"){t.dataset.c="1";t.textContent="Tocca ancora per eliminare";setTimeout(()=>{if(t.isConnected){t.dataset.c="";t.textContent="Elimina"}},3500);return}
    items=items.filter(x=>x.id!==editing.id);editing=null;persist();say("Eliminato")}});
document.addEventListener("submit",e=>{
  if(e.target.id!=="ci-f")return;e.preventDefault();
  const l=Q("#ci-l-in").value.trim(),v=Q("#ci-v-in").value.trim();if(!l||!v)return;
  if(editing){items=items.map(x=>x.id===editing.id?{...x,l,v}:x);editing=null;say("Salvato")}
  else{items.push({id:"i"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),l,v});say("Aggiunto")}
  persist()});
const _rs=typeof renderSt==="function"?renderSt:null;
if(_rs){renderSt=function(){const r=_rs.apply(this,arguments);try{if(!editing)render()}catch(e){}return r}}
render();
if(window.__ready)window.__ready.then(async()=>{
  try{db=window.claude?await claude.use("db"):null}catch(e){}
  if(!db)return;
  db.collection("info").onSnapshot(s=>{
    const d=s.docs.map(x=>x.data()).find(x=>x&&x.json);
    if(d){try{const j=JSON.parse(d.json);if(Array.isArray(j)){items=j;try{localStorage.setItem("cio_info",d.json)}catch(e){}if(!editing)render()}}catch(e){}}
    else if(items.length)persist()},()=>{})});
})();
