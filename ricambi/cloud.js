/* Backup online del magazzino ricambi (stesso account dell'app noleggi) */
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,doc,setDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
const cfg={apiKey:"AIzaSyC0F6T80165m9uP5wRaVFmFJ1yUMzm1iyg",authDomain:"lifehub-d2bbe.firebaseapp.com",projectId:"lifehub-d2bbe",storageBucket:"lifehub-d2bbe.firebasestorage.app",messagingSenderId:"817475657151",appId:"1:817475657151:web:5abaaf38828a6e5a87950a"};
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
const LU="rc_lu",getLU=()=>+localStorage.getItem(LU)||0;
let U=null,unsub=null,unsub2=null,lastU=0,timer=null,st="non collegato",ready=false,cloudN=0;
const R=()=>window.__rc,path=()=>"owners/"+U.uid+"/ric/main";
const ping=()=>{try{R()&&R().ui&&R().ui()}catch(e){}};
const nItems=o=>((o&&o.items)||[]).length;
/* Protezione: non si scrive mai online prima di aver letto i dati del server, e mai un magazzino vuoto sopra uno pieno */
async function push(){if(!U||!R()||!ready)return;const cur=R().get();
  if(!nItems(cur)&&cloudN>0){st="non salvato: magazzino vuoto";ping();return}
  const u=Date.now();lastU=u;
  await setDoc(doc(fs,path()),{j:JSON.stringify(cur),u});cloudN=nItems(cur);pushCat(u).catch(()=>{});try{localStorage.setItem(LU,String(u))}catch(e){}st="sincronizzato";ping()}
async function pushCat(u){if(!U||!R()||!R().cat||!ready)return;const c=R().cat();if(!c.length&&cloudN>0)return;
  await setDoc(doc(fs,"owners/"+U.uid+"/ric/cat"),{j:JSON.stringify(c),u:u||Date.now()})}
const fail=e=>{st="errore di sincronizzazione";console.warn(e);ping()};
window.__cloudSave=()=>{if(!U)return;st="salvataggio…";clearTimeout(timer);timer=setTimeout(()=>push().catch(fail),1500)};
function listenUse(){if(unsub2)return;unsub2=onSnapshot(doc(fs,"owners/"+U.uid+"/ric/usi"),s=>{if(s.metadata.hasPendingWrites||!s.exists()||!ready)return;const e=(s.data()||{}).e||{};try{R().usage&&R().usage(e)}catch(x){console.warn(x)}},e=>console.warn(e))}
function goReady(){if(ready)return;ready=true;listenUse();pushCat().catch(()=>{})}
function listen(){unsub=onSnapshot(doc(fs,path()),{includeMetadataChanges:true},s=>{if(s.metadata.hasPendingWrites)return;
  if(!ready&&s.metadata.fromCache)return;
  if(!s.exists()){cloudN=0;goReady();push().catch(fail);return}
  const d=s.data();try{cloudN=nItems(JSON.parse(d.j))}catch(e){}
  if(d.u===lastU){st="sincronizzato";goReady();ping();return}
  const l=getLU(),vuoto=!nItems(R().get());
  if(d.u>l||(vuoto&&cloudN>0)){try{R().apply(JSON.parse(d.j),d.u);st="sincronizzato"}catch(e){fail(e)}goReady()}
  else if(d.u<l){goReady();push().catch(fail)}else{st="sincronizzato";goReady()}ping()},e=>fail(e))}
onAuthStateChanged(auth,u=>{if(unsub){unsub();unsub=null}if(unsub2){unsub2();unsub2=null}ready=false;cloudN=0;U=u;if(u){st="collegamento…";ping();const go=()=>{if(R())listen();else setTimeout(go,200)};go()}else{st="non collegato";ping()}});
window.__cloud={user:()=>U,status:()=>st,
  login:(e,p)=>wrap(signInWithEmailAndPassword(auth,e,p)),signup:(e,p)=>wrap(createUserWithEmailAndPassword(auth,e,p)),
  logout:()=>signOut(auth),reset:e=>wrap(sendPasswordResetEmail(auth,e))};
