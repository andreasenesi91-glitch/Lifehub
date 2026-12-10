import admin from "firebase-admin";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {run} from "./core.js";
admin.initializeApp();
export const notifiche=onSchedule({schedule:"every 5 minutes",timeZone:"Europe/Rome",region:"europe-west1",memory:"256MiB",timeoutSeconds:120},async()=>{
  const r=await run({admin,test:false});console.log("Ora Roma:",r.hour,"Notifiche inviate:",r.sent)});
