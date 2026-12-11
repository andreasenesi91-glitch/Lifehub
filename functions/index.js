import admin from "firebase-admin";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {run} from "./core.js";
import {runBike,runPromemoria} from "./bike.js";
admin.initializeApp();
export const notifiche=onSchedule({schedule:"every 5 minutes",timeZone:"Europe/Rome",region:"europe-west1",memory:"256MiB",timeoutSeconds:90},async()=>{
  const r=await run({admin,test:false});console.log("Ora Roma:",r.hour,"Notifiche inviate:",r.sent)});
export const richieste=onSchedule({schedule:"every 1 minutes",region:"europe-west1",memory:"256MiB",timeoutSeconds:60},async()=>{
  const r=await runBike({admin});if(r.found)console.log("Richieste bici:",r.found,"notifiche:",r.sent)});
export const promemoria=onSchedule({schedule:"every 5 minutes",timeZone:"Europe/Rome",region:"europe-west1",memory:"256MiB",timeoutSeconds:60},async()=>{
  const r=await runPromemoria({admin});if(r.sent)console.log("Promemoria bici inviati:",r.sent)});
