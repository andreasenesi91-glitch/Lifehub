import admin from "firebase-admin";
import {getFirestore} from "firebase-admin/firestore";
admin.initializeApp();
const db=getFirestore(admin.app(),"bike");
const owners=await db.collection("owners").listDocuments();
console.log("proprietari:",owners.length);
for(const o of owners){
  const p=await db.doc(o.path+"/meta/push").get();
  console.log("token push:",p.exists?(p.data().tokens||[]).length:"nessun documento");
  const m=await db.doc(o.path+"/data/main").get();console.log("dati sincronizzati:",m.exists);
}
const r=await db.collection("requests").get();
console.log("richieste in coda:",r.size);
r.forEach(d=>console.log(" - notified:",d.data().notified,"ts:",d.data().ts&&d.data().ts.toDate().toISOString()));
const pub=await db.collection("public").get();console.log("listino pubblico:",pub.size);
for(const o of owners){const g=await db.doc(o.path+"/meta/ping").get();if(g.exists){const d=g.data();console.log("ultima prova:",new Date(d.ts).toISOString(),"consegnate:",d.ok,"fallite:",d.fail,"errore:",d.code||"-")}}
