/* Collegamento al magazzino ricambi (stesso account): scarica l'elenco e invia i ricambi usati */
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {initializeFirestore,doc,setDoc,onSnapshot,collection,getDocsFromServer,getDocFromServer,writeBatch} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
const cfg={apiKey:"AIzaSyC0F6T80165m9uP5wRaVFmFJ1yUMzm1iyg",authDomain:"lifehub-d2bbe.firebaseapp.com",projectId:"lifehub-d2bbe",storageBucket:"lifehub-d2bbe.firebasestorage.app",messagingSenderId:"817475657151",appId:"1:817475657151:web:5abaaf38828a6e5a87950a"};
const app=initializeApp(cfg,"bike-rp"),auth=getAuth(app);
const fs=initializeFirestore(app,{ignoreUndefinedProperties:true},"bike");
const err=e=>{const c=(e&&e.code)||"";
  if(/invalid-credential|wrong-password|user-not-found/.test(c))return"Email o password non corrette.";
  if(c.includes("invalid-email"))return"L'email non sembra valida.";
  if(c.includes("email-already-in-use"))return"Esiste già un account con questa email: usa Accedi.";
  if(c.includes("weak-password"))return"La password deve avere almeno 6 caratteri.";
  if(c.includes("network"))return"Nessuna connessione. Riprova.";
  if(c.includes("too-many"))return"Troppi tentativi. Aspetta un po'.";
  return"Non ha funzionato ("+(c||(e&&e.message)||"errore")+").";};
const wrap=p=>p.catch(e=>{throw new Error(err(e))});
let U=null,unsub=null,busy=false;
const outGet=()=>{try{return JSON.parse(localStorage.getItem("rp_out")||"[]")}catch(e){return[]}};
async function flush(){if(!U||busy)return;const L=outGet();if(!L.length)return;busy=true;
  try{const e={};L.forEach(x=>{e[x.id]={i:x.i,q:x.q,t:x.t}});await setDoc(doc(fs,"owners/"+U.uid+"/ric/usi"),{e},{merge:true});
    const ids=new Set(L.map(x=>x.id));localStorage.setItem("rp_out",JSON.stringify(outGet().filter(x=>!ids.has(x.id))))}catch(x){console.warn(x)}
  busy=false;window.dispatchEvent(new Event("rp-cloud"))}
onAuthStateChanged(auth,u=>{if(unsub){unsub();unsub=null}U=u;window.dispatchEvent(new Event("rp-cloud"));
  if(u){unsub=onSnapshot(doc(fs,"owners/"+u.uid+"/ric/cat"),s=>{if(!s.exists())return;const d=s.data();try{const items=JSON.parse(d.j);localStorage.setItem("rp_rcat",JSON.stringify({u:Date.now(),items}))}catch(e){}window.dispatchEvent(new Event("rp-cloud"))},e=>console.warn(e));flush()}});
window.addEventListener("online",flush);
window.__flush=flush;

/* ===== Copia online delle Riparazioni =====
   Scrive un solo PC (quello con lo stesso "dev"). I dati sono divisi: main (impostazioni, ordini, depositi), cl (clienti), m-AAAA-MM (bici del mese). */
const LS={g:k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let dev=LS.g("rp_dev");if(!dev){dev=Math.random().toString(36).slice(2)+Date.now().toString(36);LS.s("rp_dev",dev)}
const rip=(...p)=>["owners",U.uid,"rip",...p].join("/");
const hash=t=>{let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}return a.toString(36)+b.toString(36)+t.length};
const month=i=>String(i.da||(i.ts?new Date(i.ts).toISOString():"")).slice(0,7)||"senza";
function parts(D){const P={},o=Object.assign({},D);delete o.items;delete o.cl;P.main=JSON.stringify(o);P.cl=JSON.stringify(D.cl||[]);
  const M={};(D.items||[]).forEach(i=>{const k="m-"+month(i);(M[k]=M[k]||[]).push(i)});for(const k in M)P[k]=JSON.stringify(M[k]);return P}
const within=(p,ms)=>Promise.race([p,new Promise((a,b)=>setTimeout(()=>b(new Error("lento")),ms))]);
/* st: off | wait | ok | net | other (copia di un altro PC) | less (qui molte bici in meno) | err */
let bst={st:"off",at:0},bT=null,bBusy=false,bAgain=false,forced=false;
const setB=(st,x)=>{bst=Object.assign({at:bst.at},x||{},{st});window.dispatchEvent(new Event("rp-back"))};
async function back(){if(!U)return setB("off");if(bBusy){bAgain=true;return}
  const D=LS.g("rp_data");
  bBusy=true;const uid=U.uid;
  try{const s=await within(getDocFromServer(doc(fs,rip("main"))),15000),on=s.exists()?s.data():null,n=D&&D.items?D.items.length:0;
    if(on&&on.dev!==dev&&!forced){setB("other",{info:{u:on.u,n:on.n}});return}
    if(!D||!n&&!(D.cl||[]).length){setB("wait");return}
    if(on&&on.n>=10&&n<on.n*.7&&!forced){setB("less",{info:{u:on.u,n:on.n,qui:n}});return}
    let up=LS.g("rp_up");if(!up||up.uid!==uid||!on||on.dev!==dev)up={uid,h:{}};
    if(!on||on.dev!==dev){if(on){const all=await within(getDocsFromServer(collection(fs,rip())),20000);all.forEach(d=>{if(!(d.id in up.h))up.h[d.id]="?"})}}
    const P=parts(D);for(const k in up.h)if(!(k in P))P[k]="[]";
    const ch=Object.keys(P).filter(k=>up.h[k]!==hash(P[k])),now=Date.now();
    if(ch.length){for(const k of ch)if(new Blob([P[k]]).size>1000000)throw Object.assign(new Error("troppo grande"),{code:"grande"});
      /* a gruppi, con "main" sempre per ultimo */
      const rest=ch.filter(k=>k!=="main"),h=Object.assign({},up.h);
      for(let i=0;i<rest.length;i+=6){const b=writeBatch(fs),g=rest.slice(i,i+6);g.forEach(k=>b.set(doc(fs,rip(k)),{j:P[k],u:now}));await within(b.commit(),30000);g.forEach(k=>h[k]=hash(P[k]));if(on&&on.dev===dev)LS.s("rp_up",{uid,h})}
      const b=writeBatch(fs);b.set(doc(fs,rip("main")),{j:P.main,u:now,dev,n});await within(b.commit(),30000);h.main=hash(P.main);LS.s("rp_up",{uid,h})}
    forced=false;LS.s("rp_bkon",now);setB("ok",{at:now})}
  catch(e){console.warn(e);const c=String(e&&e.code||"");setB(/grande|permission|resource|invalid/.test(c)?"err":"net",{msg:c})}
  finally{bBusy=false;if(bAgain){bAgain=false;plan()}}}
const plan=()=>{if(!U)return;if(!["other","less"].includes(bst.st))setB("wait");clearTimeout(bT);bT=setTimeout(back,4000)};
window.__rpSave=plan;
window.addEventListener("online",()=>{if(U)back()});setInterval(()=>{if(U&&["net","wait","err"].includes(bst.st))back()},60000);
window.__back={get:()=>bst,
  force:()=>{forced=true;return back()},
  read:async()=>{const all=await within(getDocsFromServer(collection(fs,rip())),30000),X={};all.forEach(d=>X[d.id]=JSON.parse(d.data().j));if(!X.main)throw new Error("Online non c'è nessuna copia.");
    const D=Object.assign({},X.main,{cl:X.cl||[],items:[]});Object.keys(X).filter(k=>k.startsWith("m-")).sort().forEach(k=>D.items.push(...X[k]));return D}};
onAuthStateChanged(auth,u=>{U=u;if(u){bst.at=LS.g("rp_bkon")||0;back()}else setB("off")});
window.dispatchEvent(new Event("rp-back"));
window.__cloud={user:()=>U,login:(e,p)=>wrap(signInWithEmailAndPassword(auth,e,p)),signup:(e,p)=>wrap(createUserWithEmailAndPassword(auth,e,p)),logout:()=>signOut(auth),reset:e=>wrap(sendPasswordResetEmail(auth,e))};
