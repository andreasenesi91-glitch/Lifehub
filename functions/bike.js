import {getFirestore} from "firebase-admin/firestore";
// Controlla le nuove richieste dei clienti (database "bike") e avvisa il titolare con una notifica.
export async function runBike({admin}){
  const db=getFirestore(admin.app(),"bike"),msg=admin.messaging();
  // prova notifica richiesta dall'app (Account > Prova notifica)
  try{const ow=await db.collection("owners").listDocuments();
    for(const o of ow){const pg=await db.doc(o.path+"/meta/ping").get();if(!pg.exists||!(pg.data().ts>(pg.data().done||0)))continue;
      const ps=await db.doc(o.path+"/meta/push").get(),tk=(ps.exists&&ps.data().tokens)||[];let ok=0,fail=0,code="";
      if(tk.length){const r=await msg.sendEachForMulticast({tokens:tk,data:{title:"Notifica di prova ✓",body:"Le notifiche di Bike & Scooter Lab funzionano."},webpush:{headers:{Urgency:"high",TTL:"600"}}});ok=r.successCount;fail=r.failureCount;const e=r.responses.find(x=>!x.success);code=e&&e.error?e.error.code||"":"";const bad=tk.filter((t,i)=>!r.responses[i].success&&/not-registered|invalid-registration|invalid-argument/.test(r.responses[i].error?.code||""));if(bad.length)await db.doc(o.path+"/meta/push").update({tokens:tk.filter(t=>!bad.includes(t))})}
      else code="nessun-telefono-registrato";
      await db.doc(o.path+"/meta/ping").update({done:pg.data().ts,ok,fail,code})}}catch(e){console.warn("ping",e)}
  const snap=await db.collection("requests").where("notified","==",false).limit(25).get();
  let sent=0;
  for(const d of snap.docs){const r=d.data();
    await d.ref.update({notified:true});
    const ps=await db.doc(`owners/${r.o}/meta/push`).get();const tokens=(ps.exists&&ps.data().tokens)||[];
    if(!tokens.length)continue;
    const fmt=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)/.exec(s||"");return m?`${m[3]}/${m[2]} ${m[4]}`:""};
    const body=`${r.n} · ${fmt(r.s)} → ${fmt(r.e)} · ${r.sum||""}`.slice(0,180);
    const res=await msg.sendEachForMulticast({tokens,data:{title:"Nuova richiesta di noleggio",body},webpush:{headers:{Urgency:"high",TTL:"86400"}}});
    sent+=res.successCount;
    const bad=tokens.filter((t,i)=>!res.responses[i].success&&/not-registered|invalid-registration|invalid-argument/.test(res.responses[i].error?.code||""));
    if(bad.length)await db.doc(`owners/${r.o}/meta/push`).update({tokens:tokens.filter(t=>!bad.includes(t))});
  }
  return {found:snap.size,sent};
}

// ---- Promemoria per il titolare: riepilogo del mattino e bici in ritardo ----
const romeNow=()=>{const f=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date()).replace(" ","T");return f};
const mins=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(s||"");return m?Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5])/6e4:NaN};
export function plan(S,nowStr,sent){
  const out=[],today=nowStr.slice(0,10),hour=+nowStr.slice(11,13),nm=mins(nowStr);
  const rents=(S.rents||[]).filter(r=>r.st==="ok"&&!r.ret&&r.start&&r.end);
  const custN=id=>((S.custs||[]).find(c=>c.id===id)||{}).name||"Cliente";
  const itemN=l=>((S.items||[]).find(i=>i.id===l.item)||{}).name||"?";
  // riepilogo del mattino: dalle 8 alle 12, una volta al giorno
  const dk="mg@"+today;
  if(hour>=8&&hour<12&&!sent[dk]){
    const c=rents.filter(r=>r.start.slice(0,10)===today).length,rt=rents.filter(r=>r.end.slice(0,10)===today).length;
    const late=rents.filter(r=>mins(r.end)<nm&&r.end.slice(0,10)<today).length;
    if(c||rt||late){const p=[];if(c)p.push(c+(c===1?" consegna":" consegne"));if(rt)p.push(rt+(rt===1?" rientro":" rientri"));if(late)p.push(late+" in ritardo");
      out.push({key:dk,title:"Buongiorno! Oggi in programma",body:p.join(" · ")})}
    else out.push({key:dk,silent:true})}
  // bici in ritardo: 15 minuti dopo l'ora prevista, una sola notifica per noleggio, entro 12 ore
  for(const r of rents){const d=nm-mins(r.end);const k="late@"+r.id+"@"+r.end;
    if(d>=15&&d<=720&&!sent[k])out.push({key:k,title:"Bici non ancora rientrata",body:`${custN(r.cust)}: ${(r.lines||[]).map(l=>(l.q>1?l.q+"× ":"")+itemN(l)).join(", ")} · previsto alle ${r.end.slice(11,16)}`})}
  return out}
export async function runPromemoria({admin,now}){
  const db=getFirestore(admin.app(),"bike"),msg=admin.messaging();let sentN=0;
  const owners=await db.collection("owners").listDocuments();
  for(const o of owners){
    const ps=await db.doc(`${o.path}/meta/push`).get();const tokens=(ps.exists&&ps.data().tokens)||[];if(!tokens.length)continue;
    const md=await db.doc(`${o.path}/data/main`).get();if(!md.exists)continue;
    let S;try{S=JSON.parse(md.data().j)}catch(e){continue}
    const ar=db.doc(`${o.path}/meta/alerts`),as=await ar.get(),sent=(as.exists&&as.data().sent)||{};
    const items=plan(S,now||romeNow(),sent);if(!items.length)continue;
    const cut=Date.now()-3*864e5,ns={};for(const k in sent)if(sent[k]>=cut)ns[k]=sent[k];
    for(const it of items){
      if(!it.silent){const res=await msg.sendEachForMulticast({tokens,data:{title:it.title,body:it.body},webpush:{headers:{Urgency:"high",TTL:"43200"}}});sentN+=res.successCount}
      ns[it.key]=Date.now()}
    await ar.set({sent:ns})}
  return {sent:sentN}}
