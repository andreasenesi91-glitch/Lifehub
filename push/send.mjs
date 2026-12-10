// Prova manuale delle notifiche (da GitHub Actions, solo su richiesta).
import admin from "firebase-admin";
import {run} from "../functions/core.js";
const sa=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({credential:admin.credential.cert(sa)});
const r=await run({admin,test:process.env.TEST==="1"});
console.log("Ora Roma:",r.hour,"Notifiche inviate:",r.sent);
