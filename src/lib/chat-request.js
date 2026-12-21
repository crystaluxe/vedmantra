"use client";
export async function chatRequest(path, options = {}) {
  if (!path.startsWith("/api/chat/") && !path.startsWith("/api/payment/")) throw new Error("Invalid chat path");
  const {auth} = await import("./firebase");
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", "Bearer " + token);
  const response = await fetch(path, {...options, headers, cache:"no-store", redirect:"error"});
  if (response.status === 401 && !token && !window.location.pathname.startsWith("/profile")) {
    window.location.replace("/login?next=" + encodeURIComponent(window.location.pathname));
  }
  return response;
}
