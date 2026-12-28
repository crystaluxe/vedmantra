import test from "node:test";
import assert from "node:assert/strict";
import {GET} from "../src/app/api/ad-region/route.js";
import {adsChoice,refreshAdRegion} from "../src/lib/meta.js";

test("country decisions are private and use the ingress IP only",async()=>{
  for(const ip of ["49.36.0.1","2405:201:1::1","8.8.8.8","127.0.0.1","bad",""]){
    const headers=new Headers({"x-forwarded-for":"49.36.0.1","cf-ipcountry":"IN"});
    if(ip)headers.set("x-real-ip",ip);
    const res=GET({headers});
    assert.match(res.headers.get("cache-control"),/no-store/);
    assert.deepEqual(await res.json(),{india:["49.36.0.1","2405:201:1::1"].includes(ip)});
  }
});
test("India defaults are transient and never override opt-outs",async t=>{
  const original=globalThis.fetch;
  t.after(()=>{globalThis.fetch=original;delete globalThis.window;delete globalThis.localStorage});
  let saved=null;
  globalThis.localStorage={getItem:()=>saved};
  globalThis.window={navigator:{}};
  globalThis.fetch=async()=>Response.json({india:true});
  await refreshAdRegion();
  assert.equal(adsChoice(),"on");
  saved="off";
  assert.equal(adsChoice(),"off");
  saved=null;
  window.navigator.globalPrivacyControl=true;
  assert.equal(adsChoice(),"off");
  window.navigator.globalPrivacyControl=false;
  globalThis.fetch=async()=>Response.json({india:false});
  await refreshAdRegion();
  assert.equal(adsChoice(),null);
  globalThis.fetch=async()=>{throw Error("offline")};
  await refreshAdRegion();
  assert.equal(adsChoice(),null);
  saved="on";
  await refreshAdRegion();
  assert.equal(adsChoice(),"on");
});
