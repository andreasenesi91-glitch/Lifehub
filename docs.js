/* Life Hub - Documenti della casa (ricevute, garanzie, bollette, contratti) */
(function(){
const Q=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CAT=[["Ricevute","🧾"],["Garanzie","🛡️"],["Bollette","⚡"],["Contratti","📄"],["Altro","📁"]];
const emo=c=>(CAT.find(x=>x[0]===c)||CAT[4])[1];
let docs=[];try{const j=JSON.parse(localStorage.getItem("cio_docs")||"[]");if(Array.isArray(j))docs=j}catch(e){}
let db=null,editing=null,filter="",isNew=false;
const gen=()=>"d"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const say=t=>{try{toast(t)}catch(e){}};
function persistLocal(){try{localStorage.setItem("cio_docs",JSON.stringify(docs))}catch(e){}}
function put(d){const i=docs.findIndex(x=>x.id===d.id);if(i<0)docs.push(d);else docs[i]=d;persistLocal();if(db)db.collection("docs").doc(d.id).set(d).catch(()=>say("Non salvato"))}
function drop(id){docs=docs.filter(x=>x.id!==id);persistLocal();if(db)db.collection("docs").doc(id).delete().catch(()=>{});
  try{window.__att&&window.__att.refs(id).forEach(f=>window.__att.remove(f.id))}catch(e){}}
function fmt(d){try{return new Date(d+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"})}catch(e){return d}}
function render(){
  const c=Q("#dc");if(!c)return;
  if(editing){edit(c);return}
  const cnt=id=>{try{return window.__att?window.__att.refs(id).length:0}catch(e){return 0}};
  const list=docs.filter(d=>!filter||d.c===filter).sort((a,b)=>(b.ts||0)-(a.ts||0));
  c.innerHTML='<button class="back" id="dc-back" type="button"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Indietro</button>'+
    '<div style="height:8px"></div><b style="font-size:20px">Documenti della casa</b><div class="sub" style="margin:4px 0 10px;font-size:14px">Ricevute, garanzie, bollette e contratti: foto e note, visibili a tutta la casa.</div>'+
    '<div class="dcf"><button type="button" data-c=""'+(filter?"":' class="on"')+'>Tutti</button>'+CAT.map(x=>'<button type="button" data-c="'+x[0]+'"'+(filter===x[0]?' class="on"':'')+'>'+x[1]+' '+x[0]+'</button>').join("")+'</div>'+
    '<div id="dc-l">'+(list.length?list.map(d=>'<div class="row go dc-r" data-id="'+d.id+'"><span class="em">'+emo(d.c)+'</span><div class="m"><div class="t">'+esc(d.t)+'</div><div class="sub">'+esc(d.c||"Altro")+(d.d?" · "+fmt(d.d):"")+(cnt(d.id)?" · 📎 "+cnt(d.id):"")+'</div></div></div>').join(""):'<div class="empty">'+(docs.length?"Nessun documento in questa categoria.":"Ancora nessun documento.")+'</div>')+'</div>'+
    '<button class="btn" id="dc-add" type="button" style="width:100%;margin-top:12px">＋ Aggiungi documento</button>'}
function edit(c){
  const d=editing;
  c.innerHTML='<button class="back" id="dc-cx" type="button"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'+(isNew?"Annulla":"Indietro")+'</button>'+
    '<div style="height:8px"></div><b style="font-size:20px">'+(isNew?"Nuovo documento":"Documento")+'</b>'+
    '<form id="dc-f" style="margin-top:10px"><label class="fl wide"><span>Titolo</span><input id="dc-t" required maxlength="60" placeholder="es. Garanzia lavatrice" value="'+esc(d.t||"")+'"></label>'+
    '<label class="fl"><span>Categoria</span><select id="dc-c">'+CAT.map(x=>'<option'+(x[0]===(d.c||"Ricevute")?" selected":"")+'>'+x[0]+'</option>').join("")+'</select></label>'+
    '<label class="fl"><span>Data (facoltativa)</span><input id="dc-d" type="date" value="'+esc(d.d||"")+'"></label>'+
    '<div id="dc-ph"></div>'+
    '<label class="fl wide"><span>Note</span><textarea id="dc-n" rows="3" maxlength="400" placeholder="Numero di serie, negozio, scadenza garanzia…">'+esc(d.n||"")+'</textarea></label>'+
    '<button class="btn f" type="submit">'+(isNew?"Salva":"Salva modifiche")+'</button>'+(isNew?'':'<button class="btn f sec dng" id="dc-del" type="button">Elimina documento</button>')+'</form>';
  window.__dcRef=d.id;
  if(window.__att){const b=window.__att.block();b.dataset.k="dc";Q("#dc-ph").append(b);window.__att.fill(b)}}
document.addEventListener("click",e=>{
  const c=Q("#dc");if(!c||!c.contains(e.target))return;
  const t=e.target.closest("button,.dc-r");if(!t)return;
  if(t.id==="dc-back"){go("hm");return}
  if(t.id==="dc-add"){editing={id:gen(),c:"Ricevute"};isNew=true;render();return}
  if(t.id==="dc-cx"){if(isNew){try{window.__att.refs(editing.id).forEach(f=>window.__att.remove(f.id))}catch(x){}}editing=null;window.__dcRef=null;render();return}
  if(t.id==="dc-del"){if(t.dataset.c!=="1"){t.dataset.c="1";t.textContent="Tocca ancora per eliminare";setTimeout(()=>{if(t.isConnected){t.dataset.c="";t.textContent="Elimina documento"}},3500);return}
    drop(editing.id);editing=null;window.__dcRef=null;render();say("Eliminato");return}
  if(t.closest(".dcf")&&t.dataset.c!=null){filter=t.dataset.c;render();return}
  if(t.classList.contains("dc-r")){editing=docs.find(x=>x.id===t.dataset.id);isNew=false;if(editing)render();return}});
document.addEventListener("submit",e=>{
  if(e.target.id!=="dc-f")return;e.preventDefault();
  const t=Q("#dc-t").value.trim();if(!t)return;
  put({...editing,t,c:Q("#dc-c").value,d:Q("#dc-d").value,n:Q("#dc-n").value.trim(),ts:editing.ts||Date.now(),by:editing.by||(typeof meName!=="undefined"?meName:"")});
  editing=null;window.__dcRef=null;render();say("Salvato")});
// ingresso: targhetta in Home e riga in Impostazioni
function open(){editing=null;filter="";go("dc");render()}
document.addEventListener("click",e=>{if(e.target.closest("#dcp")||e.target.closest(".smr[data-g=documenti]"))open()});
render();
if(window.__ready)window.__ready.then(async()=>{
  try{db=window.claude?await claude.use("db"):null}catch(e){}
  if(!db)return;
  db.collection("docs").onSnapshot(s=>{docs=s.docs.map(x=>x.data()).filter(x=>x&&x.id);persistLocal();if(!editing)render()},()=>{});
  if(docs.length)docs.forEach(d=>{/* prima sincronizzazione dei documenti locali */db.collection("docs").doc(d.id).get().then(x=>{if(!x.exists)db.collection("docs").doc(d.id).set(d).catch(()=>{})}).catch(()=>{})})});
})();
