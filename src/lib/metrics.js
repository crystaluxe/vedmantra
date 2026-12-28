import {metaEvent} from "./meta.js";
// Only fixed event names, amounts and verified order references leave the app.
export function metric(name, fields={}, once) {
  if(typeof window==="undefined")return;
  if(name==="sign_up")metaEvent("CompleteRegistration");
  if(name==="checkout_opened")metaEvent("InitiateCheckout",Number(fields.value));
  try {
    const key="vm:ga:"+name+":"+once;
    if(once && localStorage.getItem(key))return;
    window.dataLayer ||= [];
    function enqueue(){window.dataLayer.push(arguments)}
    (window.gtag || enqueue)("event",name,{...fields,send_to:"G-EYJL0RXSV6"});
    if(once)localStorage.setItem(key,"1");
  } catch { /* Analytics must never interrupt a payment or login. */ }
}
export function receipts(list) {
  for(const {id,amount} of list || []) {
    if(!/^order_[a-zA-Z0-9]+$/.test(id)||!(amount>0))continue;
    const money={value:Number(amount),currency:"INR"};
    metaEvent("Purchase",money.value,id);
    metric("wallet_recharge",money,id);
    metric("purchase",{...money,transaction_id:id,items:[{item_id:"wallet",item_name:"Wallet recharge",price:Number(amount),quantity:1}]},id);
  }
}
export function checkoutTracker(amount){
  const sent=new Set();
  return stage=>{
    if(stage==="Verifying"){sent.add(stage);return;}
    const name={"Pack selected":"begin_checkout","Checkout opened":"checkout_opened",Cancelled:"payment_abandoned",Failed:"payment_failed","Load failed":"payment_failed","Order failed":"payment_failed","Verification failed":"payment_pending"}[stage];
    if(!name||sent.has(name)||stage==="Cancelled"&&(sent.has("payment_failed")||sent.has("Verifying")))return;
    sent.add(name);
    metric(name,{value:amount,currency:"INR"});
  }
}
