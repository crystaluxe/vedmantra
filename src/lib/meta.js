const pixel = "2284167042132134";
const preference = "vm:meta-ads:v1";
const pages = new Set(["/", "/login", "/wallet", "/crystaluxe"]);
// Never persist an inferred region as the visitor's permission.
let indiaDefault=false;
let generation=0;
export async function refreshAdRegion(){
  const request=++generation;
  indiaDefault=false;
  if(adsChoice()!=null)return;
  try {
    const response=await fetch("/api/ad-region",{cache:"no-store",signal:AbortSignal.timeout(3000)});
    const data=response.ok && await response.json();
    if(request===generation)indiaDefault=data?.india===true;
  } catch { /* Retain opt-in fallback. */ }
}
export function adsChoice(){
  try {
    if(window.navigator?.globalPrivacyControl) return "off";
    const saved=localStorage.getItem(preference);
    if(saved!=null)return saved==="on"?"on":"off";
    return indiaDefault?"on":null;
  } catch { return "off"; }
}
export function chooseAds(enabled){
  try {
    localStorage.setItem(preference,enabled?"on":"off");
    if(!enabled) window.fbq?.("consent","revoke");
    window.dispatchEvent(new Event("vm-ads"));
  } catch { /* Storage unavailable. Leave tracking disabled. */ }
}
// Meta includes browser URLs. Exclude private paths, return URLs and session parameters.
export function eligible(url){
  const {pathname,searchParams,hash,hostname}=new URL(url);
  if(!["vedmantra.one","www.vedmantra.one"].includes(hostname)||!pages.has(pathname)||hash)return false;
  for(const [key,value] of searchParams){
    if(!/^(fbclid|utm_source|utm_campaign|utm_medium|utm_content|utm_term|utm_id)$/.test(key) ||
       !/^[a-zA-Z0-9._~ -]{1,512}$/.test(value))return false;
  }
  return true;
}
function initialize(){
  if(window.fbq)return window.fbq;
  function queue(){
    if(queue.callMethod)queue.callMethod.apply(queue,arguments);
    else queue.queue.push(arguments);
  }
  Object.assign(queue,{push:queue,disablePushState:true,loaded:true,version:"2.0",queue:[]});
  window.fbq=window._fbq=queue;
  queue("set","autoConfig",false,pixel);
  queue("init",pixel);
  const script=document.createElement("script");
  script.async=true;
  script.src="https://connect.facebook.net/en_US/fbevents.js";
  script.referrerPolicy="no-referrer";
  document.head.appendChild(script);
  return queue;
}
export function metaEvent(name,amount,id){
  try {
    if(adsChoice()!=="on" || !eligible(window.location.href))return;
    if(document.referrer){
      const ref=new URL(document.referrer);
      if((ref.hostname.endsWith(".vedmantra.one")||ref.hostname==="vedmantra.one")&&!eligible(ref.href))return;
    }
    const path=window.location.pathname;
    const params={};
    if(name==="CompleteRegistration" && path!=="/login")return;
    if(name==="InitiateCheckout"||name==="Purchase"){
      if(path!=="/wallet"||!Number.isFinite(amount)||amount<=0)return;
      params.value=amount;
      params.currency="INR";
    }else if(!["PageView","CompleteRegistration"].includes(name))return;
    if(name==="Purchase"){
      if(!/^order_[a-zA-Z0-9]+$/.test(id))return;
      const key="vm:meta:purchase:"+id;
      if(localStorage.getItem(key))return;
      initialize()("trackSingle",pixel,name,params,{eventID:id});
      localStorage.setItem(key,"1");
    }else initialize()("trackSingle",pixel,name,params);
  }catch { /* Ad blockers must never interrupt checkout or sign-in. */ }
}
