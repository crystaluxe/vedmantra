"use client";
import Link from "next/link";
import {useState} from "react";

// Avoid downloading a page for every card or calculator in a long list.
export default function RouteLink({href, children, ...props}) {
  const [intent, setIntent] = useState(false);
  if (props.target || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/chat/"))
    return <a {...props} href={href}>{children}</a>;
  const warm = () => {
    if (!navigator.connection?.saveData && !navigator.connection?.effectiveType?.includes("2g")) setIntent(true);
  };
  const publicPage = /^\/(calculators|kundli|kundli-matching|panchang|support)(\/|$)/.test(href);
  return <Link {...props} href={href} prefetch={publicPage && intent}
    onMouseEnter={warm} onFocus={warm} onTouchStart={warm}>{children}</Link>;
}
