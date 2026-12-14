/* Life Hub - elenco centrale delle funzioni Pro (per ora tutte sbloccate: sono solo etichette) */
(function(){
const Q=s=>document.querySelector(s);
const PRO={
  badges:true,   // false = nasconde le etichette PRO
  price:"",
  done:[
    ["🔔","Notifiche complete","Orario a scelta, raccolta la sera prima, preavviso di 7 giorni"],
    ["📅","Tasto Avvisami","Aggiungi la scadenza al calendario del telefono"],
    ["🐾","Animali","Più animali, colori, accessori e movimento in giardino"],
    ["🧾","Foto e allegati","Allega foto di scontrini e bollette a spese e scadenze"],
    ["📁","Documenti della casa","Archivio di ricevute, garanzie, bollette e contratti con foto"],
    ["🧮","Più liste di spese","Una lista per le vacanze, una cena, un viaggio: oltre a quella della casa"],
    ["🌦️","Meteo sulla casa","Pioggia e neve vere sulla casa, in base a dove sei"],
    ["🔒","Privato o condiviso","Scegli se un impegno lo vedi solo tu o tutta la casa"],
    ["🔄","Compiti a turno","Pulizie e faccende che ruotano tra le persone"],
    ["🏠","Più case","Passa da una casa all'altra senza uscire dall'account"],
    ["🎃","Eventi speciali","Natale, Pasqua, Halloween, Ferragosto e San Valentino sulla casa"],
    ["🗓️","Spese in arrivo","Le rate e le scadenze con un costo, mese per mese, con il totale da mettere da parte"],
    ["🎯","Budget mensile","Fissi un tetto di spesa al mese per ogni lista e l'app ti avvisa quando lo superi"],
    ["⏭️","Salta rata","Salta una rata o una scadenza ripetuta (es. la donna delle pulizie sotto Natale)"],
    ["🧾","Rate in automatico sulle spese","Ogni rata finisce da sola nella lista spese che scegli"],
    ["💶","Chi paga quanto","Grafici e riepilogo per persona e per mese"]
  ],
  soon:[
    ["📲","Widget","La Home del telefono con le prossime scadenze"]
  ]
};
window.PRO=PRO;
function badges(){document.documentElement.toggleAttribute("data-nopro",!PRO.badges)}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
  const c=Q("#pr");if(!c)return;
  const li=a=>a.map(x=>'<div class="row pr-r"><span class="em">'+x[0]+'</span><div class="m"><div class="t">'+esc(x[1])+'</div><div class="sub">'+esc(x[2])+'</div></div></div>').join("");
  c.innerHTML='<b>Life Hub Pro</b><div class="sub" style="font-size:14px;line-height:1.45;margin-top:4px">Per ora <b>tutte le funzioni sono gratuite</b>, anche quelle con la targhetta PRO.</div>'+
    '<div class="sub" style="font-size:13.5px;line-height:1.5;margin-top:8px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--ac) 12%,transparent)">In futuro alcune funzioni PRO potrebbero diventare a pagamento. Se succederà, ti avviseremo qui nell\'app prima di qualsiasi cambiamento.</div>'+
    '<div class="gh">Funzioni PRO già disponibili</div>'+li(PRO.done)+'<div class="gh">In arrivo</div>'+li(PRO.soon)}
badges();render();
})();
