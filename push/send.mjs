// Invia ogni mattina la notifica con le scadenze (eseguito da GitHub Actions).
import admin from "firebase-admin";
const sa=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({credential:admin.credential.cert(sa)});
const db=admin.firestore(),msg=admin.messaging();
const test=process.env.TEST==="1";
const rome=d=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome"}).format(d); // YYYY-MM-DD
const today=rome(new Date());
const dn=s=>Math.round((new Date(s+"T00:00:00Z")-new Date(today+"T00:00:00Z"))/864e5);
const shift=(d,r)=>{const x=new Date(d+"T12:00:00Z");if(r==="m")x.setUTCMonth(x.getUTCMonth()+1);else x.setUTCFullYear(x.getUTCFullYear()+1);return x.toISOString().slice(0,10)};
const eff=x=>{if(!x.date)return"";if(x.type!=="ric")return x.date;let d=x.date;while(d<today)d=shift(d,"y");return d};
const list=async col=>{const s=await col.get();return s.docs.map(d=>({id:d.id,...d.data()}))};
const gcache={};
const users=await db.collection("users").listDocuments();
let sent=0;
for(const uref of users){
  const ps=await uref.collection("meta").doc("push").get();
  const tokens=ps.exists?(ps.data().tokens||[]):[];
  if(!tokens.length)continue;
  const gs=await uref.collection("meta").doc("group").get();
  const gid=gs.exists?gs.data().gid:null;
  let items=await list(uref.collection("deadlines"));
  if(gid){if(!gcache[gid])gcache[gid]=await list(db.collection("groups").doc(gid).collection("deadlines"));items=items.concat(gcache[gid])}
  const late=[],td=[],tm=[];
  for(const x of items){
    if(x.done||!x.date||x.type==="att"||x.type==="alt")continue;
    const n=dn(eff(x));const t=x.time?x.time+" ":"";
    if(n<0)late.push(x.title);else if(n===0)td.push(t+x.title);else if(n===1)tm.push(t+x.title);
  }
  const parts=[];
  const fmt=(l,a)=>l+": "+a.slice(0,3).join(", ")+(a.length>3?" +"+(a.length-3):"");
  if(late.length)parts.push(fmt("In ritardo",late));
  if(td.length)parts.push(fmt("Oggi",td));
  if(tm.length)parts.push(fmt("Domani",tm));
  if(!parts.length&&!test)continue;
  const body=parts.length?parts.join(" · "):"Nessuna scadenza: casa in ordine ☀️";
  const r=await msg.sendEachForMulticast({tokens,data:{title:test?"Life Hub (prova)":"Life Hub",body},webpush:{headers:{Urgency:"high",TTL:"43200"}}});
  sent+=r.successCount;
  const bad=[];r.responses.forEach((x,i)=>{if(!x.success&&/registration-token-not-registered|invalid-argument|invalid-registration/.test(x.error?.code||""))bad.push(tokens[i])});
  if(bad.length)await uref.collection("meta").doc("push").update({tokens:admin.firestore.FieldValue.arrayRemove(...bad)});
}
console.log("Notifiche inviate:",sent);
