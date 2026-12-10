/* Life Hub - Più case: elenco e cambio casa */
(function(){
const Q=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let busy=false;
async function render(){
  const c=Q("#hs"),A=window.__app;if(!c||!A||!A.houses)return;
  let l=[];try{l=await A.houses()}catch(e){}
  if(!l.length)return;
  let h='<div class="gh" style="margin-top:12px">Le tue case <em class="pro">PRO</em></div>';
  l.forEach(x=>{h+='<button type="button" class="row hs-r'+(x.active?' on':'')+'" data-g="'+esc(x.gid)+'"><span class="em">🏠</span><div class="m"><div class="t">'+esc(x.name)+'</div><div class="sub">'+(x.active?"Quella che stai usando":"Tocca per passare a questa casa")+'</div></div>'+(x.active?'<span class="hs-ck">✓</span>':'')+'</button>'});
  h+='<button type="button" class="btn sec" id="hs-add" style="margin-top:8px;width:100%">＋ Aggiungi un\'altra casa <em class="pro">PRO</em></button><div class="sub" style="margin-top:6px">Crei una nuova casa o entri con un codice. Le tue case restano separate: scadenze, spesa e spese non si mischiano.</div>';
  c.innerHTML=h}
document.addEventListener("click",async e=>{
  const A=window.__app;
  if(e.target.closest(".smr[data-g=gruppo]")){setTimeout(render,50);return}
  const r=e.target.closest(".hs-r");
  if(r&&A&&!busy){if(r.classList.contains("on"))return;busy=true;try{toast("Cambio casa…")}catch(x){}A.switchTo(r.dataset.g).catch(()=>{busy=false});return}
  if(e.target.closest("#hs-add")&&A)A.addHouse()});
window.addEventListener("lh-group",()=>{if(Q("#s-st[data-open=gruppo]"))render()});
})();
