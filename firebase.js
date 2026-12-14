import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail,updateProfile,deleteUser,reauthenticateWithCredential,EmailAuthProvider} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,collection as fsCol,doc as fsDoc,setDoc,getDoc,deleteDoc,onSnapshot,updateDoc,arrayUnion,arrayRemove,getDocs} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
const cfg={apiKey:"AIzaSyC0F6T80165m9uP5wRaVFmFJ1yUMzm1iyg",authDomain:"lifehub-d2bbe.firebaseapp.com",projectId:"lifehub-d2bbe",storageBucket:"lifehub-d2bbe.firebasestorage.app",messagingSenderId:"817475657151",appId:"1:817475657151:web:5abaaf38828a6e5a87950a"};
const q=s=>document.querySelector(s);
const app=initializeApp(cfg),auth=getAuth(app);
let fs;try{fs=initializeFirestore(app,{localCache:persistentLocalCache(),ignoreUndefinedProperties:true})}catch(e){fs=initializeFirestore(app,{ignoreUndefinedProperties:true})}
window.__push={vapid:"BHum-x_-eSVjbdpOsqT7V5aXyhG7ymhXSfZvi50l4YmbG8QCPWliOfOU0C4EwB44-vcLPjSZmTXCC02KkSrM_IA",
  async enable(){
    const u=auth.currentUser;if(!u)throw new Error("login");
    if(!("Notification" in window)||!("serviceWorker" in navigator))throw new Error("unsupported");
    const perm=await Notification.requestPermission();if(perm!=="granted")throw new Error("denied");
    const {getMessaging,getToken}=await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging.js");
    const reg=await navigator.serviceWorker.ready;
    const token=await getToken(getMessaging(app),{vapidKey:window.__push.vapid,serviceWorkerRegistration:reg});
    if(!token)throw new Error("notoken");
    await setDoc(fsDoc(fs,"users/"+u.uid+"/meta/push"),{tokens:arrayUnion(token),name:u.displayName||"",ts:Date.now(),...(window.__pushPrefs?window.__pushPrefs():{})},{merge:true});
    return token},
  async save(o){const u=auth.currentUser;if(!u)return;await setDoc(fsDoc(fs,"users/"+u.uid+"/meta/push"),o,{merge:true})}};
const errIt=e=>{const c=(e&&e.code)||"";
  if(/invalid-credential|wrong-password|user-not-found/.test(c))return"E-mail o password non corrette.";
  if(c.includes("invalid-email"))return"L'e-mail non sembra valida.";
  if(c.includes("email-already-in-use"))return"Esiste già un account con questa e-mail: usa Accedi.";
  if(c.includes("weak-password"))return"La password deve avere almeno 6 caratteri.";
  if(c.includes("requires-recent-login"))return"Per sicurezza esci, rientra e riprova.";
  if(c.includes("network"))return"Nessuna connessione. Riprova.";
  if(c.includes("too-many"))return"Troppi tentativi. Aspetta un po' e riprova.";
  if(c.includes("operation-not-allowed"))return"L'accesso con e-mail non è attivo nel progetto Firebase.";
  if(c.includes("permission"))return"Permesso negato dal database: controlla le regole di sicurezza.";
  return"Qualcosa non ha funzionato ("+(c||"errore")+").";};
let mode="in",regP=null;
q("#au-seg").onclick=e=>{const b=e.target.closest("button");if(!b)return;mode=b.dataset.m;
  document.querySelectorAll("#au-seg button").forEach(x=>x.classList.toggle("on",x===b));
  q("#au-name").hidden=mode!=="up";q("#au-go").textContent=mode==="up"?"Crea account":"Accedi";
  q("#au-pw").autocomplete=mode==="up"?"new-password":"current-password";q("#au-err").textContent=""};
q("#au-f").onsubmit=async e=>{e.preventDefault();q("#au-err").textContent="";
  const m=q("#au-mail").value.trim(),p=q("#au-pw").value,n=q("#au-name").value.trim();
  try{
    if(mode==="up"){regP=(async()=>{const c=await createUserWithEmailAndPassword(auth,m,p);if(n)await updateProfile(c.user,{displayName:n})})();await regP}
    else await signInWithEmailAndPassword(auth,m,p);
  }catch(x){regP=null;q("#au-err").textContent=errIt(x)}};
q("#au-rst").onclick=async()=>{const m=q("#au-mail").value.trim();
  if(!m){q("#au-err").textContent="Scrivi prima la tua e-mail qui sopra.";return}
  try{await sendPasswordResetEmail(auth,m);q("#au-err").textContent="Ti ho inviato un'e-mail per reimpostare la password."}catch(x){q("#au-err").textContent=errIt(x)}};
const KEEP=["theme","skin","wx","snd","pslot","pwaste","pearly","pturn","pal","pbud","pnx","pau","pri","psl","pmo","ev","spmode","exper"].map(k=>"cio_"+k);
const clr=all=>{try{Object.keys(localStorage).filter(k=>k.startsWith("cio_")&&(all?k!=="cio_theme"&&k!=="cio_skin":!KEEP.includes(k))).forEach(k=>localStorage.removeItem(k))}catch(e){}};
const out=async()=>{try{await signOut(auth)}catch(e){}clr(true);location.reload()};
q("#gr-out").onclick=out;q("#gr-new").onsubmit=q("#gr-join").onsubmit=e=>e.preventDefault();
const rnd=()=>{const a=new Uint8Array(10);crypto.getRandomValues(a);return Array.from(a,x=>"abcdefghjkmnpqrstuvwxyz23456789"[x%31]).join("")};
async function dropHouse(gref,gid){
  const s=await getDoc(gref);const all=((s.exists()&&s.data().all)||[]).filter(x=>x!==gid);
  if(all.length)await setDoc(gref,{gid:all[0],all});else await deleteDoc(gref)}
function chooseGroup(u,gref,cancelable){
  return new Promise((res,rej)=>{
    q("#grp").hidden=false;const er=q("#gr-err");er.textContent="";
    const gx=q("#gr-x");gx.hidden=!cancelable;gx.onclick=()=>{q("#grp").hidden=true;rej(new Error("cancel"))};
    const done=async gid=>{await setDoc(gref,{gid,all:arrayUnion(gid)},{merge:true});q("#grp").hidden=true;res(gid)};
    q("#gr-new").onsubmit=async e=>{e.preventDefault();er.textContent="";
      try{const gid=rnd();await setDoc(fsDoc(fs,"groups/"+gid),{name:(q("#gr-n").value.trim()||"Casa"),members:[u.uid],created:Date.now()});await done(gid)}catch(x){er.textContent=errIt(x)}};
    q("#gr-join").onsubmit=async e=>{e.preventDefault();er.textContent="";
      const gid=q("#gr-c").value.trim();
      try{await updateDoc(fsDoc(fs,"groups/"+gid),{members:arrayUnion(u.uid)});await done(gid)}
      catch(x){er.textContent=(x&&/not-found|permission/.test(x.code||""))?"Codice non valido.":errIt(x)}};
  });
}
function shim(u,gid){
  const P=p=>{const pre="data/users/"+u.uid+"/";
    if(p.startsWith(pre)){let r=p.slice(pre.length);if(r==="profile")r="meta/profile";else if(r==="lists/deadlines")r="deadlines";else if(r==="lists/purchases")r="purchases";return"users/"+u.uid+"/"+r}
    return"groups/"+gid+"/"+p};
  const dref=r=>({set:o=>setDoc(r,o),delete:()=>deleteDoc(r),get:async()=>{const s=await getDoc(r);return{exists:s.exists(),data:()=>s.data()}}});
  const db={collection:p=>{const c=fsCol(fs,P(p));return{onSnapshot:(ok,err)=>onSnapshot(c,s=>ok({docs:s.docs.map(d=>({data:()=>d.data()}))}),err),doc:id=>dref(fsDoc(c,id))}},doc:p=>dref(fsDoc(fs,P(p)))};
  const user={me:async()=>({id:u.uid,name:(auth.currentUser&&auth.currentUser.displayName)||""})};
  const downloads={save:async({filename,data})=>{const b=new Blob([data],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}};
  window.claude={use:async n=>({db,user,downloads})[n]||null};
}
onAuthStateChanged(auth,async u=>{
  if(!u){q("#grp").hidden=true;q("#auth").hidden=false;return}
  q("#auth").hidden=true;
  if(regP)await regP.catch(()=>{});
  try{
    const gref=fsDoc(fs,"users/"+u.uid+"/meta/group");
    const s=await getDoc(gref);let gid=s.exists()?s.data().gid:null;
    if(gid){try{const g0=await getDoc(fsDoc(fs,"groups/"+gid));if(g0.exists()&&!(g0.data().members||[]).includes(u.uid)){await dropHouse(gref,gid);gid=null}}catch(e){}}
    if(gid&&!(s.data().all||[]).includes(gid))setDoc(gref,{gid,all:arrayUnion(gid)},{merge:true}).catch(()=>{});
    if(!gid){const s2=await getDoc(gref);const o=s2.exists()?(s2.data().all||[]):[];gid=o.length?o[0]:await chooseGroup(u,gref);if(o.length)await setDoc(gref,{gid},{merge:true})}
    let gname="Gruppo",mem=[];const gd=fsDoc(fs,"groups/"+gid);
    try{const g=await getDoc(gd);if(g.exists()){gname=g.data().name||gname;mem=g.data().members||[]}}catch(e){}
    shim(u,gid);
    const A=window.__app={gid,gname,email:u.email,uid:u.uid,members:mem,admin:mem[0]===u.uid,signOut:out,
      houses:async()=>{const s=await getDoc(gref);const all=(s.exists()&&s.data().all)||[gid];if(!all.includes(gid))all.unshift(gid);
        return Promise.all(all.map(async g=>{let n="Casa";try{const d=await getDoc(fsDoc(fs,"groups/"+g));if(d.exists())n=d.data().name||n;else return null}catch(e){}return{gid:g,name:n,active:g===gid}})).then(a=>a.filter(Boolean))},
      switchTo:async g=>{if(g===gid)return;await setDoc(gref,{gid:g,all:arrayUnion(g)},{merge:true});clr(false);location.reload()},
      addHouse:async()=>{try{await chooseGroup(u,gref,true)}catch(e){return}clr(false);location.reload()},
      deleteAccount:async pw=>{
        const cu=auth.currentUser;if(!cu||!cu.email)throw new Error("login");
        await reauthenticateWithCredential(cu,EmailAuthProvider.credential(cu.email,pw));
        const wipe=async path=>{const s=await getDocs(fsCol(fs,path));for(const d of s.docs)await deleteDoc(d.ref)};
        const GC=["deadlines","shopping","expenses","members","explists","waste","pets","info","docs","files","fileidx","people"];
        const s0=await getDoc(gref),all=[...new Set([...(s0.exists()&&s0.data().all||[]),gid])];
        for(const g of all){try{const gd0=fsDoc(fs,"groups/"+g),d=await getDoc(gd0);if(!d.exists())continue;const m=d.data().members||[];
          if(m.every(x=>x===u.uid)){for(const c of GC)await wipe("groups/"+g+"/"+c);await deleteDoc(gd0)}
          else{try{await deleteDoc(fsDoc(fs,"groups/"+g+"/people/"+u.uid))}catch(e){}await updateDoc(gd0,{members:arrayRemove(u.uid)})}}catch(e){}}
        for(const c of ["deadlines","purchases","meta"])await wipe("users/"+u.uid+"/"+c);
        await deleteUser(cu);clr(true);location.reload()},
      rename:async n=>{await updateDoc(gd,{name:n.slice(0,24)})},remove:async id=>{if(!A.admin||id===u.uid)return;try{await deleteDoc(fsDoc(fs,"groups/"+gid+"/people/"+id))}catch(e){}await updateDoc(gd,{members:arrayRemove(id)})}};
    onSnapshot(gd,g=>{if(!g.exists())return;const m=g.data().members||[];
      if(!m.includes(u.uid)){dropHouse(gref,gid).catch(()=>{}).then(()=>{clr(false);location.reload()});return}
      A.members=m;A.admin=m[0]===u.uid;A.gname=g.data().name||A.gname;window.dispatchEvent(new Event("lh-group"))},()=>{});
    window.__go();
  }catch(x){
    q("#grp").hidden=false;q("#gr-err").textContent=errIt(x)+" Se il problema resta, esci e riprova."}
});
