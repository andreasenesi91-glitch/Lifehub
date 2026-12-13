// Logica di invio notifiche (usata da Cloud Functions e dalla prova manuale).
export async function run({admin,test}){
const db=admin.firestore(),msg=admin.messaging();
const tz=d=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome"}).format(d);
const now=new Date(),today=tz(now);
const hour=+new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Rome",hour:"numeric",hour12:false}).format(now)%24;
const minute=+new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Rome",minute:"numeric"}).format(now);
// da data/ora locali (Roma) a istante UTC in millisecondi
const romeMs=(d,t)=>{const [y,m,dd]=d.split("-").map(Number),[hh,mm]=(t||"09:00").split(":").map(Number);let g=Date.UTC(y,m-1,dd,hh,mm);
  for(let i=0;i<2;i++){const p=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Rome",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",hour12:false}).formatToParts(new Date(g)).map(x=>[x.type,x.value]));
    const as=Date.UTC(+p.year,+p.month-1,+p.day,(+p.hour)%24,+p.minute);g+=Date.UTC(y,m-1,dd,hh,mm)-as}return g};
const dn=s=>Math.round((new Date(s+"T00:00:00Z")-new Date(today+"T00:00:00Z"))/864e5);
const shift=(d,r)=>{const x=new Date(d+"T12:00:00Z");if(r==="m")x.setUTCMonth(x.getUTCMonth()+1);else x.setUTCFullYear(x.getUTCFullYear()+1);return x.toISOString().slice(0,10)};
const eff=x=>{if(!x.date)return"";if(x.type!=="ric")return x.date;let d=x.date;while(d<today)d=shift(d,"y");return d};
const list=async col=>{const s=await col.get();return s.docs.map(d=>({id:d.id,...d.data()}))};
const IMPORTANT=["Assicurazione","Bollo auto","Revisione","Affitto"];
// raccolta differenziata
const TY={umido:"Umido",plastica:"Plastica",carta:"Carta",vetro:"Vetro",indiff:"Indifferenziato",verde:"Verde",altro:"Altro"};
const isoWeek=d=>{const t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y)/864e5+1)/7)};
const wasteTomorrow=cfg=>{
  if(!cfg||!cfg.r)return[];
  const d=new Date(today+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+1);
  const r=cfg.r[d.getUTCDay()]||{},ab=isoWeek(d)%2===1?"A":"B",out=[];
  for(const id of Object.keys(TY)){const s=r[id];if(s===1||(s===2&&ab==="A")||(s===3&&ab==="B"))out.push(id==="altro"&&cfg.o?cfg.o:TY[id])}
  return out};
const nowMs=Date.now();
const gcache={},wcache={},ncache={},bcache={},ecache={};
const eurF=n=>n.toLocaleString("it-IT",{maximumFractionDigits:0})+" €";
const getE=async gid=>{if(!ecache[gid]){const g=db.collection("groups").doc(gid);const [es,bs,ms]=await Promise.all([list(g.collection("expenses")),list(g.collection("explists")),list(g.collection("members"))]);ecache[gid]={es,bs,ms}}return ecache[gid]};
const netOf=(E,ms,l)=>{const ex=E.filter(e=>(e.list||"main")===l),names=new Set(ms.filter(m=>(m.list||"main")===l).map(m=>m.name));
  ex.forEach(e=>{if(e.by)names.add(e.by);if(e.who)names.add(e.who)});const ns=[...names],net={};ns.forEach(n=>net[n]=0);
  ex.forEach(e=>{const a=+e.amt||0;if(!e.by||!a)return;net[e.by]+=a;if(e.mode==="full"&&e.who)net[e.who]-=a;else ns.forEach(n=>net[n]-=a/ns.length)});return net};
const users=await db.collection("users").listDocuments();
let sent=0;
const shiftF=(d,r)=>{const x=new Date(d+"T12:00:00Z"),dd=x.getUTCDate();
  if(r==="m"||r==="3m"||r==="6m"){x.setUTCDate(1);x.setUTCMonth(x.getUTCMonth()+(r==="m"?1:r==="3m"?3:6));x.setUTCDate(Math.min(dd,new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).getUTCDate()))}
  else if(r==="d")x.setUTCDate(x.getUTCDate()+1);else if(r==="w")x.setUTCDate(x.getUTCDate()+7);else if(r==="2w")x.setUTCDate(x.getUTCDate()+14);else x.setUTCFullYear(x.getUTCFullYear()+1);
  return x.toISOString().slice(0,10)};
const fmt=(l,a)=>l+": "+a.slice(0,3).join(", ")+(a.length>3?" +"+(a.length-3):"");
for(const uref of users){
  const ps=await uref.collection("meta").doc("push").get();
  const P=ps.exists?ps.data():{};
  const tokens=P.tokens||[];
  if(!tokens.length)continue;
  const wantNx=P.nx!==false,wantAu=P.au!==false,wantRi=P.ri!==false,wantSl=P.sl!==false,wantMo=P.mo!==false,wantAl=P.al!==false,wantBud=["a","100","0"].includes(P.bud)?P.bud:"a";
  const slot=[8,12,19].includes(P.slot)?P.slot:8,wantWaste=P.waste!==false,early=P.early!==false,wantTurn=P.turn!==false;
  let sentMap=null,dirty=false;const aref=uref.collection("meta").doc("alerts");
  const getMap=async()=>{if(!sentMap){const a=await aref.get();sentMap=a.exists?a.data():{}}return sentMap};
  const dgK="dg@"+today,waK="wa@"+today;let doDl=test||hour===slot,doWaste=test||(wantWaste&&hour===19);
  if(!test&&(doDl||doWaste)){const m=await getMap();if(m[dgK])doDl=false;if(m[waK])doWaste=false}
  const gs=await uref.collection("meta").doc("group").get();
  const gid=gs.exists?gs.data().gid:null;
  const parts=[];
  let myName="";
  const alerts=[];
  if(gid){const k=gid+"/"+uref.id;if(!(k in ncache)){try{const p=await db.collection("groups").doc(gid).collection("people").doc(uref.id).get();ncache[k]=p.exists?(p.data().name||""):""}catch(e){ncache[k]=""}}myName=ncache[k]}
  let items=await list(uref.collection("deadlines"));
  if(gid){if(!gcache[gid])gcache[gid]=await list(db.collection("groups").doc(gid).collection("deadlines"));items=items.concat(gcache[gid])}
  // avvisi per il singolo impegno (campo "al" = minuti prima)
  {const hasAl=items.some(x=>x.al!=null&&x.al!==""&&!x.done&&x.date);
   if(hasAl&&!test&&wantAl){const sm=await getMap();
    for(const x of items){
      if(x.al==null||x.al===""||x.done||!x.date)continue;
      if(x.alBy&&x.alBy!==myName)continue;
      const ev=romeMs(eff(x),x.time),at=ev-x.al*60000,k=x.id+"@"+eff(x)+"@"+x.al;
      if(sm[k]||nowMs<at||nowMs>at+90*60000)continue;
      const mins=Math.round((ev-nowMs)/60000);
      alerts.push({k,title:"⏰ "+x.title,body:(mins<=1?"Adesso":mins<60?"Tra "+mins+" minuti":mins<1440?"Tra "+Math.round(mins/60)+" ore":"Domani")+(x.time?" · "+x.time:"")+(x.place?" · "+x.place:"")})}}}
  // nuova spesa registrata da un'altra persona (ultimi 35 minuti)
  if(gid&&!test&&wantNx&&myName){const E=(await getE(gid)).es,rec=E.filter(e=>!e.settle&&!e.auto&&e.ts&&nowMs-e.ts<35*60000&&e.ts<=nowMs+60000&&e.by&&e.by!==myName);
    if(rec.length){const sm=await getMap();for(const e of rec.slice(0,3)){const k="ex@"+e.id;if(sm[k])continue;alerts.push({k,title:"💶 Nuova spesa",body:e.by+" ha speso "+eurF(+e.amt||0)+(e.text?" · "+e.text:"")})}}}
  // budget mensile delle liste spese: avviso all'80% e al 100%
  if(gid&&!test&&wantBud!=="0"){
    if(!(gid in bcache)){try{const {es,bs}=await getE(gid),ym=today.slice(0,7),sp={};
      for(const e of es){if(e.settle||!e.ts||tz(new Date(e.ts)).slice(0,7)!==ym)continue;const l=e.list||"main";sp[l]=(sp[l]||0)+(+e.amt||0)}
      bcache[gid]={ym,sp,bud:bs.filter(b=>b.bud&&b.amt>0),names:Object.fromEntries(bs.filter(b=>!b.bud).map(b=>[b.id,b.name])),inc:{}};
      for(const x of (gcache[gid]||[])){if(x.type!=="scad"||!(x.amt>0)||!x.by||x.vis==="me"||x.xn===true||x.done||!x.date)continue;const l=x.xl||"main",sk=x.sk||[];let d=x.date,left=x.n>1?(x.left==null?x.n:x.left):(x.rep?24:1),i=0,g=0;
        while(i<left&&g++<80){if(!sk.includes(d)){if(d.slice(0,7)===ym&&!(g===1&&x.posted===d))bcache[gid].inc[l]=(bcache[gid].inc[l]||0)+x.amt;i++}if(!x.rep)break;d=shiftF(d,x.rep);if(d.slice(0,7)>ym)break}}}catch(e){bcache[gid]={ym:"",sp:{},bud:[],names:{}}}}
    const B=bcache[gid];
    if(B.bud.length){const sm=await getMap(),eur=n=>n.toLocaleString("it-IT",{maximumFractionDigits:0})+" €";
      for(const b of B.bud){const l=b.id.slice(4),s0=B.sp[l]||0,ic=(B.inc||{})[l]||0,s=s0+ic,p=s/b.amt,nm=l==="main"?"Spese casa":(B.names[l]||"Lista spese");
        const th=p>=1?100:p>=.8?80:0;if(!th||(wantBud==="100"&&th!==100))continue;const k="bud"+th+"@"+B.ym+"@"+l;if(sm[k])continue;
        alerts.push({k,title:th===100?"🔴 Budget superato":"🟠 Sei all'80% del budget",body:nm+": speso "+eur(s0)+(ic?" + in arrivo "+eur(ic):"")+" su "+eur(b.amt)+" questo mese"})}}}
  if(!doDl&&!doWaste&&!alerts.length)continue;
  if(doDl){
    const late=[],td=[],tm=[],soon=[];
    for(const x of items){
      if(x.done||!x.date)continue;
      const mine=x.type==="att"||x.type==="alt";
      if(mine&&(!wantTurn||(x.who&&x.who!=="Tutti"&&x.who!==myName)))continue;
      const n=dn(eff(x)),t=(x.rot&&x.who===myName?"🔄 Tocca a te: ":"")+(x.time?x.time+" ":"");
      if(n<0)late.push(x.title);else if(n===0)td.push(t+x.title);else if(n===1)tm.push(t+x.title);
      else if(early&&n===7&&IMPORTANT.includes(x.cat))soon.push(x.title);
    }
    if(late.length)parts.push(fmt("⚠️ In ritardo",late));
    if(td.length)parts.push(fmt("📌 Oggi",td));
    if(tm.length)parts.push(fmt("🗓️ Domani",tm));
    if(soon.length)parts.push(fmt("⏳ Tra 7 giorni",soon));
    // rate e scadenze con costo: oggi e domani
    {const oggi=[],dom=[];for(const x of items){if(x.type!=="scad"||!(x.amt>0)||!x.by||x.vis==="me"||x.xn===true||x.done||!x.date)continue;const n=dn(x.date);
      if(n===0&&wantAu)oggi.push(x.title+" "+eurF(x.amt));else if(n===1&&wantRi)dom.push(x.title+" "+eurF(x.amt))}
      if(oggi.length)parts.push(fmt("💶 Oggi si addebita",oggi));if(dom.length)parts.push(fmt("💶 Domani si addebita",dom))}
    if(gid&&myName&&(wantSl||wantMo)){
      const dow=new Date(today+"T12:00:00Z").getUTCDay(),first=today.slice(8)==="01";
      if((wantSl&&dow===1)||(wantMo&&first)){const {es,bs,ms}=await getE(gid),nmL=l=>l==="main"?"Spese casa":((bs.find(b=>b.id===l)||{}).name||"Lista spese"),
        ls=[...new Set(es.map(e=>e.list||"main"))];
        if(wantSl&&dow===1){const dv=[];for(const l of ls){const v=netOf(es,ms,l)[myName];if(v!==undefined&&v<-5)dv.push(nmL(l)+" "+eurF(-v))}if(dv.length)parts.push(fmt("💸 Devi ancora pagare",dv))}
        if(wantMo&&first){const pd=new Date(today+"T12:00:00Z");pd.setUTCDate(0);const pm=pd.toISOString().slice(0,7),mn=new Intl.DateTimeFormat("it-IT",{month:"long",timeZone:"UTC"}).format(pd),rows=[];
          for(const l of ls){let t=0;for(const e of es){if((e.list||"main")===l&&!e.settle&&e.ts&&tz(new Date(e.ts)).slice(0,7)===pm)t+=+e.amt||0}if(t<=0)continue;
            const bd=bs.find(b=>b.bud&&b.amt>0&&b.id==="bud_"+l);rows.push(nmL(l)+" "+eurF(t)+(bd?" (budget "+Math.round(t/bd.amt*100)+"%)":""))}
          if(rows.length)parts.push(fmt("📊 Spese di "+mn,rows))}}}
  }
  if(doWaste&&gid){
    if(!(gid in wcache)){try{const w=await db.collection("groups").doc(gid).collection("waste").doc("cfg").get();wcache[gid]=w.exists?JSON.parse(w.data().json):null}catch(e){wcache[gid]=null}}
    const w=wasteTomorrow(wcache[gid]);
    if(w.length)parts.push("🗑️ Domani raccolta: "+w.join(", ")+" — esponi stasera");
  }
  for(const a of alerts){
    const r=await msg.sendEachForMulticast({tokens,data:{title:a.title,body:a.body},webpush:{headers:{Urgency:"high",TTL:"3600"}}});
    sent+=r.successCount;sentMap[a.k]=nowMs;dirty=true}
  const save=async()=>{if(!dirty)return;const keep=Object.fromEntries(Object.entries(sentMap).filter(([k,v])=>typeof v==="number"&&nowMs-v<(k.startsWith("bud")?40:10)*864e5));await aref.set(keep)};
  if(!test){if(doDl){(await getMap())[dgK]=nowMs;dirty=true}if(doWaste){(await getMap())[waK]=nowMs;dirty=true}}
  await save();
  if(!parts.length&&!test)continue;
  const body=parts.length?parts.join("\n"):"Nessuna scadenza: casa in ordine ☀️";
  const r=await msg.sendEachForMulticast({tokens,data:{title:test?"Life Hub (prova)":"Life Hub",body},webpush:{headers:{Urgency:"high",TTL:"43200"}}});
  sent+=r.successCount;
  const bad=[];r.responses.forEach((x,i)=>{if(!x.success&&/registration-token-not-registered|invalid-argument|invalid-registration/.test(x.error?.code||""))bad.push(tokens[i])});
  if(bad.length)await uref.collection("meta").doc("push").update({tokens:admin.firestore.FieldValue.arrayRemove(...bad)});
}
return{hour,sent}

}
