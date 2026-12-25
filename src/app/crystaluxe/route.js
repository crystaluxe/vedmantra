const page = `<!doctype html>
<html lang="en-IN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#590d21">
<title>Join the Crystaluxe Android test</title>
<meta name="description" content="Join the tester group and install Crystaluxe from Google Play. For Android users in India aged 13 and up.">
<meta property="og:title" content="Test Crystaluxe on Android">
<meta property="og:description" content="Join the group, then opt in on Google Play. Please stay enrolled for 14 days.">
<meta property="og:url" content="https://vedmantra.one/crystaluxe">
<style>
*{box-sizing:border-box}body{margin:0;background:#fff9f1;color:#431626;font:16px/1.5 system-ui,sans-serif}header{text-align:center;background:radial-gradient(ellipse at 50% 0,#882139,#49091c);color:#ffe4a9;padding:30px 16px 48px}h1,h2{font-family:Georgia,serif;font-weight:500;margin:0}h1{font-size:42px;line-height:1.15}header p{letter-spacing:2px;text-transform:uppercase;font-size:12px;margin:10px 0 0}main{max-width:504px;padding:0 16px 32px;margin:-26px auto 0}section{border:1px solid #e8cfab;background:#fffefa;padding:22px;border-radius:20px;box-shadow:0 8px 26px #510d2210}h2{font-size:23px}p{margin:8px 0 15px}section p,footer{font-size:15px;color:#644d4a}a{color:#710e28;text-underline-offset:3px}section a{display:block;border-radius:12px;padding:14px 8px;text-align:center;text-decoration:none;background:#690f27;color:white;font-weight:600}a:focus-visible{outline:3px solid #b57619;outline-offset:3px}hr{border:0;border-top:1px solid #efdfcd;margin:22px 0}footer{padding:10px;text-align:center}strong{color:#690f27}
</style></head>
<body><header><svg width="63" height="48" viewBox="0 0 70 54" aria-hidden="true"><path fill="none" stroke="#efd08a" stroke-width="3" d="M12 3H58L68 16 42 50 16 16 26 3M44 3 54 16 28 50 2 16 12 3M29 11H41L45 16 35 29 25 16Z"/></svg><h1>Crystaluxe</h1><p>Android test · India · Ages 13+</p></header>
<main><section><h2>1. Join the tester group</h2>
<p>Use the <strong>same Google account</strong> you use in the Play Store. Tap “Join group”, confirm and return here. You don’t need access to conversations.</p>
<a href="https://groups.google.com/g/crystaluxe-android-testers" target="_blank" rel="noopener noreferrer">Join Google Group ↗</a>
<hr><h2>2. Install Crystaluxe</h2>
<p>Choose “Become a tester” on Google Play, then follow the download link. Please stay in the group and opted in for at least 14 days.</p>
<a href="https://play.google.com/apps/testing/in.crystaluxe.shop" target="_blank" rel="noopener noreferrer">Become a tester ↗</a></section>
<footer><p>Try search, favourites and the shopping bag. No purchase is needed. Any orders you place are real.</p>
<p>If Google Play says you’re ineligible, check your Google account and try again later.</p>
<a href="mailto:crystaluxewebsite@gmail.com?subject=Crystaluxe%20Android%20feedback">Send feedback</a></footer></main></body></html>`;

export function GET() {
  return new Response(page, {headers: {"Content-Type":"text/html; charset=utf-8"}});
}
