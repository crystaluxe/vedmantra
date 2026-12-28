import { NextResponse } from "next/server";
import {deskRoute,remember,remembered,lifetime} from "./lib/desk-session.mjs";

const cookie="vm-admin-gate";
const options={path:"/admin",httpOnly:true,secure:true,sameSite:"strict"};

export async function middleware(request) {
  const pathname = request.nextUrl.pathname;
  if(pathname==="/admin/logout" && request.method==="POST"){
    if(request.headers.get("x-desk-logout")!=="1")return new NextResponse(null,{status:403});
    const response=new NextResponse(null,{status:204});
    response.cookies.set(cookie,"",{...options,maxAge:0});
    return response;
  }
  const password=process.env.ADMIN_PASSWORD;
  const desk=deskRoute(pathname);
  const saved=desk && await remembered(request.cookies.get(cookie)?.value,password);
  if(!saved){
    const auth=request.headers.get("authorization");
    let valid=false;
    if(password && auth?.startsWith("Basic ")){
      try{valid=atob(auth.slice(6))==="admin:"+password}catch{valid=false}
    }
    if(!valid)return new NextResponse("Authentication required",{
      status:401,headers:{"WWW-Authenticate":'Basic realm="Vedmantra Admin"',"Cache-Control":"no-store"}
    });
  }
  let response;
  if(pathname.startsWith("/admin/api/")){
    const url=request.nextUrl.clone();
    url.pathname=pathname.replace("/admin/api/","/api/admin/");
    response=NextResponse.rewrite(url);
  }else response=NextResponse.next();
  if(desk){
    response.headers.set("Cache-Control","private, no-store");
    if(!saved && pathname!=="/admin/api/team"){
      response.cookies.set(cookie,await remember(password),{...options,maxAge:lifetime});
    }
  }
  return response;
}

export const config = {matcher:["/admin/:path*","/api/admin/:path*"]};
