// Firebase owns token refresh. The profile cache alone cannot establish a session.
export async function restoreCustomer(account,storage,request,current){
  if(!current())return;
  if(!account){
    storage.removeItem("astro-user");
    storage.removeItem("vm-customer-session");
    return "guest";
  }
  let cached;
  try { cached=JSON.parse(storage.getItem("astro-user")); } catch { /* Rebuild corrupt cache. */ }
  // Older releases signed out by deleting only the profile. Never resurrect
  // a leftover Firebase identity from a device that was signed out that way.
  if(!cached && storage.getItem("vm-customer-session")!==account.uid)return "invalid";
  if(cached?.phone!==account.phoneNumber)storage.removeItem("astro-user");
  let token;
  try { token=await account.getIdToken(); }
  catch(e){
    if(!["auth/user-disabled","auth/user-token-expired","auth/invalid-user-token"].includes(e.code))throw e;
    if(!current())return;
    storage.removeItem("astro-user");
    return "invalid";
  }
  if(!current())return;

  const response=await request("/api/auth/firebase-login",{
    cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000),
    headers:{Authorization:"Bearer "+token}
  });
  if(!current())return;
  if([401,403,404].includes(response.status)){
    storage.removeItem("astro-user");
    return "invalid";
  }
  if(!response.ok)throw Error("Profile unavailable");
  const {user}=await response.json();
  if(!current())return;
  if(!user?.id||user.phone!==account.phoneNumber)throw Error("Profile mismatch");
  storage.setItem("vm-customer-session",account.uid);
  storage.setItem("astro-user",JSON.stringify(user));
  return "ready";
}
