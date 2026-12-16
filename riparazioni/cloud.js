/* Collegamento al magazzino ricambi (stesso account): scarica l'elenco e invia i ricambi usati */
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {initializeFirestore,doc,setDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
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
window.__cloud={user:()=>U,login:(e,p)=>wrap(signInWithEmailAndPassword(auth,e,p)),signup:(e,p)=>wrap(createUserWithEmailAndPassword(auth,e,p)),logout:()=>signOut(auth),reset:e=>wrap(sendPasswordResetEmail(auth,e))};
