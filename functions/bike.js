import {getFirestore} from "firebase-admin/firestore";
// Controlla le nuove richieste dei clienti (database "bike") e avvisa il titolare con una notifica.
export async function runBike({admin}){
  const db=getFirestore(admin.app(),"bike"),msg=admin.messaging();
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
