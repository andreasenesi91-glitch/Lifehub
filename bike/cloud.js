/* Collegamento online: login, sincronizzazione, richieste clienti, notifiche */
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,collection,doc,setDoc,getDoc,deleteDoc,onSnapshot,query,where,arrayUnion} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
const cfg={apiKey:"AIzaSyC0F6T80165m9uP5wRaVFmFJ1yUMzm1iyg",authDomain:"lifehub-d2bbe.firebaseapp.com",projectId:"lifehub-d2bbe",storageBucket:"lifehub-d2bbe.firebasestorage.app",messagingSenderId:"817475657151",appId:"1:817475657151:web:5abaaf38828a6e5a87950a"};
const VAPID="BHum-x_-eSVjbdpOsqT7V5aXyhG7ymhXSfZvi50l4YmbG8QCPWliOfOU0C4EwB44-vcLPjSZmTXCC02KkSrM_IA";
const app=initializeApp(cfg,"bike"),auth=getAuth(app);
let fs;try{fs=initializeFirestore(app,{localCache:persistentLocalCache(),ignoreUndefinedProperties:true},"bike")}catch(e){fs=initializeFirestore(app,{ignoreUndefinedProperties:true},"bike")}
const err=e=>{const c=(e&&e.code)||"";
  if(/invalid-credential|wrong-password|user-not-found/.test(c))return"Email o password non corrette.";
  if(c.includes("invalid-email"))return"L'email non sembra valida.";
  if(c.includes("email-already-in-use"))return"Esiste già un account con questa email: usa Accedi.";
  if(c.includes("weak-password"))return"La password deve avere almeno 6 caratteri.";
  if(c.includes("network"))return"Nessuna connessione. Riprova.";
  if(c.includes("too-many"))return"Troppi tentativi. Aspetta un po'.";
  if(c.includes("permission"))return"Permesso negato dal database.";
  return"Non ha funzionato ("+(c||(e&&e.message)||"errore")+").";};
const wrap=p=>p.catch(e=>{throw new Error(err(e))});
const LU="bk_lu",getLU=()=>+localStorage.getItem(LU)||0;
let U=null,unsubs=[],lastU=0,timer=null,st="non collegato",ph0=[],sentPub="",sent={},busy=Promise.resolve(),pushOn=false;
const B=()=>window.__bk;
const P=()=>"owners/"+U.uid;
const stat=s=>{st=s};
async function pubSync(){if(!U||!B())return;try{const pj=JSON.stringify(B().pub());if(pj!==sentPub){await setDoc(doc(fs,"public/"+U.uid),JSON.parse(pj));sentPub=pj}}catch(e){console.warn(e)}}
async function push(){if(!U||!B())return;const S=B().get(),u=Date.now(),ph=[];
  const cs=S.custs.map(c=>{const o=Object.assign({},c);const has=!!(c.doc||c.hasDoc);if(has)ph.push(c.id);o.hasDoc=has;delete o.doc;return o});
  for(const c of S.custs){if(c.doc){const sig=c.doc.length+":"+c.doc.slice(-40);if(sent[c.id]!==sig){await setDoc(doc(fs,P()+"/docs/"+c.id),{d:c.doc,u});sent[c.id]=sig}}}
  for(const id of ph0)if(!ph.includes(id)){try{await deleteDoc(doc(fs,P()+"/docs/"+id))}catch(e){}delete sent[id]}
  lastU=u;await setDoc(doc(fs,P()+"/data/main"),{j:JSON.stringify(Object.assign({},S,{custs:cs})),u,ph});
  ph0=ph;try{localStorage.setItem(LU,String(u))}catch(e){}
  const pj=JSON.stringify(B().pub());if(pj!==sentPub){await setDoc(doc(fs,"public/"+U.uid),JSON.parse(pj));sentPub=pj}
  stat("sincronizzato")}
const queue=()=>{busy=busy.then(push).catch(e=>{stat("errore di sincronizzazione");console.warn(e)})};
window.__cloudSave=()=>{try{localStorage.setItem(LU,String(Date.now()))}catch(e){}if(!U)return;clearTimeout(timer);timer=setTimeout(queue,1500)};
function applyMain(d){try{const o=JSON.parse(d.j);const loc=B().get();const keep={};loc.custs.forEach(c=>{if(c.doc)keep[c.id]=c.doc});
  o.custs=(o.custs||[]).map(c=>keep[c.id]?Object.assign(c,{doc:keep[c.id]}):c);ph0=d.ph||[];B().apply(o,d.u)}catch(e){console.warn(e)}}
const done=new Set();
function listen(){const uid=U.uid;
  unsubs.push(onSnapshot(doc(fs,P()+"/data/main"),s=>{if(s.metadata.hasPendingWrites)return;
    if(!s.exists()){queue();return}const d=s.data();if(d.u===lastU){pubSync();return}stat("sincronizzato");
    if(d.u>getLU()||!B().hasData())applyMain(d);else if(d.u<getLU())queue();pubSync()},e=>stat("errore: "+(e.code||""))));
  unsubs.push(onSnapshot(query(collection(fs,"requests"),where("o","==",uid)),async s=>{
    const add=[],del=[];s.docChanges().forEach(c=>{if(c.type==="removed")return;const id=c.doc.id;
      if(!done.has(id)){done.add(id);add.push(c.doc)}
      if(c.doc.data().notified===true)del.push(c.doc)});
    let n=0;for(const d of add){if(B().addReq(Object.assign({id:d.id},d.data())))n++}
    if(n){B().persist();B().refresh()}
    try{if(add.length)await (busy=busy.then(push));
      for(const d of del)await deleteDoc(d.ref).catch(()=>{});
      for(const d of add)if(d.data().notified!==true)setTimeout(()=>deleteDoc(d.ref).catch(()=>{}),18e4)}catch(e){console.warn(e)}},e=>console.warn(e)))}
onAuthStateChanged(auth,u=>{unsubs.forEach(f=>f());unsubs=[];U=u;done.clear();sent={};sentPub="";
  if(u){stat("in collegamento…");listen();try{unsubs.push(onSnapshot(doc(fs,P()+"/ric/cat"),x=>{if(!x.exists())return;try{localStorage.setItem("bk_rcat",JSON.stringify({u:Date.now(),items:JSON.parse(x.data().j)}))}catch(e){}window.dispatchEvent(new Event("bk-rcat"))},e=>console.warn(e)))}catch(e){}useFlush();navigator.serviceWorker&&Notification&&(pushOn=Notification.permission==="granted"&&!!localStorage.getItem("bk_push"))}else stat("non collegato");
  if(B())B().refresh()});
/* Pezzi del Magazzino montati sulle bici a noleggio: si scalano dal Magazzino (stesso canale dell'app Riparazioni) */
let useBusy=false;
async function useFlush(){if(!U||useBusy)return;let L=[];try{L=JSON.parse(localStorage.getItem("bk_out")||"[]")}catch(e){}if(!L.length)return;useBusy=true;
  try{const e={};L.forEach(x=>{e[x.id]={i:x.i,q:x.q,t:x.t}});await setDoc(doc(fs,P()+"/ric/usi"),{e},{merge:true});const ids=new Set(L.map(x=>x.id));let cur=[];try{cur=JSON.parse(localStorage.getItem("bk_out")||"[]")}catch(x){}localStorage.setItem("bk_out",JSON.stringify(cur.filter(x=>!ids.has(x.id))))}catch(x){console.warn(x)}
  useBusy=false;window.dispatchEvent(new Event("bk-rcat"))}
window.__bkUse=useFlush;setInterval(useFlush,60000);window.addEventListener("online",useFlush);
window.__cloud={user:()=>U,status:()=>st,pushOn:()=>pushOn,
  login:(e,p)=>wrap(signInWithEmailAndPassword(auth,e,p)),signup:(e,p)=>wrap(createUserWithEmailAndPassword(auth,e,p)),
  logout:()=>signOut(auth),reset:e=>wrap(sendPasswordResetEmail(auth,e)),
  link:()=>U?new URL("richiesta.html?o="+U.uid,location.href).href:"",
  async getDoc(id){const s=await getDoc(doc(fs,P()+"/docs/"+id));return s.exists()?s.data().d:""},
  async testPush(){if(!U)throw new Error("Accedi prima");const ts=Date.now();await setDoc(doc(fs,P()+"/meta/ping"),{ts});
    for(let i=0;i<24;i++){await new Promise(r=>setTimeout(r,5000));const g=await getDoc(doc(fs,P()+"/meta/ping"));const d=g.exists()?g.data():{};if(d.done>=ts)return d}
    throw new Error("Nessuna risposta dal server: riprova tra poco")},
  async enablePush(){if(!U)throw new Error("Accedi prima");
    if(!("Notification" in window)||!("serviceWorker" in navigator))throw new Error("Questo telefono non supporta le notifiche. Su iPhone: aggiungi l'app alla Home.");
    const perm=await Notification.requestPermission();if(perm!=="granted")throw new Error("Notifiche non consentite");
    const {getMessaging,getToken,deleteToken}=await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging.js");
    const reg=await navigator.serviceWorker.ready,m=getMessaging(app);
    // ripartiamo da zero: elimina vecchio token e vecchia iscrizione (iOS le invalida se le notifiche non vengono mostrate)
    try{await deleteToken(m)}catch(e){}
    try{const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch(e){}
    const t=await getToken(m,{vapidKey:VAPID,serviceWorkerRegistration:reg});
    if(!t)throw new Error("Non riesco ad attivarle");
    await setDoc(doc(fs,P()+"/meta/push"),{tokens:arrayUnion(t),ts:Date.now()},{merge:true});localStorage.setItem("bk_push","1");pushOn=true;return t}};
if(B())B().refresh();else window.addEventListener("bk-ready",()=>B().refresh());
