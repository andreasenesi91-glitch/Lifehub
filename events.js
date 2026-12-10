/* Life Hub - eventi speciali sulla casa (Pasqua, Halloween, Ferragosto, San Valentino) */
(function(){
const R=document.documentElement;
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;return new Date(y,mo-1,da)}
function which(d){
  const y=d.getFullYear(),t=new Date(y,d.getMonth(),d.getDate()).getTime(),D=864e5,E=easter(y).getTime();
  if(t>=E-7*D&&t<=E+D)return"easter";
  const m=d.getMonth(),g=d.getDate();
  if((m===9&&g>=24)||(m===10&&g===1))return"halloween";
  if(m===7&&g>=10&&g<=16)return"ferragosto";
  if(m===1&&g>=11&&g<=14)return"love";
  return""}
function on(){try{return localStorage.getItem("cio_ev")!=="0"}catch(e){return true}}
function upd(){
  let ev=on()?which(new Date()):"";
  try{const f=new URLSearchParams(location.search).get("ev");if(f)ev=f}catch(e){}
  if(ev)R.dataset.ev=ev;else delete R.dataset.ev}
upd();setInterval(upd,600000);
document.addEventListener("click",e=>{if(e.target.closest('.tg[data-k="ev"]'))setTimeout(upd,50)});
window.__evUpd=upd;
})();
