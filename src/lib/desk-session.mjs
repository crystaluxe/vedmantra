// This proof only remembers the outer HTTP gate. All dashboard data still
// requires a fresh Firebase token and a current role check by the team API.
export const lifetime = 184 * 86400;
export const deskRoute = path => ['/admin','/admin/','/admin/api/team'].includes(path);
const bytes = new TextEncoder();
const key = password => crypto.subtle.importKey(
  'raw',bytes.encode('vedmantra/admin-gate/v1/'+password),
  {name:'HMAC',hash:'SHA-256'},false,['sign','verify']
);
export async function remember(password,now=Date.now()){
  const data=(now+lifetime*1000)+'.'+crypto.randomUUID();
  const signature=await crypto.subtle.sign('HMAC',await key(password),bytes.encode(data));
  return data+'.'+btoa(String.fromCharCode(...new Uint8Array(signature)));
}
export async function remembered(value,password,now=Date.now()){
  if(!password||!value||value.length>120)return false;
  const [until,nonce,mac,...extra]=value.split('.');
  if(extra.length||!nonce||!mac||!(Number(until)>now&&Number(until)<=now+lifetime*1000))return false;
  try{
    return await crypto.subtle.verify('HMAC',await key(password),
      Uint8Array.from(atob(mac),c=>c.charCodeAt(0)),bytes.encode(until+'.'+nonce));
  }catch{return false}
}
