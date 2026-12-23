/* Backup online incassi e spese (stesso account dell'app noleggi) */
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
const LU="ic_lu",getLU=()=>+localStorage.getItem(LU)||0;
let U=null,unsub=null,lastU=0,timer=null,st="non collegato",got=false,pend=false;
const R=()=>window.__rc,path=()=>"owners/"+U.uid+"/inc/main";
const ping=()=>{try{R()&&R().ui&&R().ui()}catch(e){}};
async function push(){if(!U||!R())return;const u=Date.now();lastU=u;
  await setDoc(doc(fs,path()),{j:JSON.stringify(R().get()),u});try{localStorage.setItem(LU,String(u))}catch(e){}st="sincronizzato";ping()}
const fail=e=>{st="errore di sincronizzazione";console.warn(e);ping()};
/* Prima di aver letto i dati dal cloud non si invia niente (evita di sovrascrivere con un PC vuoto) */
window.__cloudSave=()=>{if(!U)return;if(!got){pend=true;return}st="salvataggio…";clearTimeout(timer);timer=setTimeout(()=>push().catch(fail),1500)};
function listen(){unsub=onSnapshot(doc(fs,path()),{includeMetadataChanges:true},s=>{if(s.metadata.hasPendingWrites)return;if(s.metadata.fromCache&&!got)return;got=true;
  if(!s.exists()){push().catch(fail);return}
  const d=s.data();if(d.u===lastU){st="sincronizzato";ping();return}
  const l=getLU();
  if(d.u>l){try{R().apply(JSON.parse(d.j),d.u);st="sincronizzato"}catch(e){fail(e)}}
  else if(d.u<l||pend){push().catch(fail)}else st="sincronizzato";pend=false;ping()},e=>fail(e))}
onAuthStateChanged(auth,u=>{if(unsub){unsub();unsub=null}U=u;got=false;if(u){st="collegamento…";ping();const go=()=>{if(R())listen();else setTimeout(go,200)};go()}else{st="non collegato";ping()}});
window.__cloud={user:()=>U,status:()=>st,
  login:(e,p)=>wrap(signInWithEmailAndPassword(auth,e,p)),signup:(e,p)=>wrap(createUserWithEmailAndPassword(auth,e,p)),
  logout:()=>signOut(auth),reset:e=>wrap(sendPasswordResetEmail(auth,e))};
