"use client";
import {useEffect} from "react";


export default function Motion() {

  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const hero = document.querySelector(".vm-hero");
    if (!hero) return;
    let visible = true;
    const sync = () => hero.classList.toggle("vm-rest", !visible || document.hidden);
    const observer = new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; sync();});
    observer.observe(hero);
    document.addEventListener("visibilitychange",sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange",sync);
      hero.classList.remove("vm-rest");
    };
  },[]);
  return null;
}
