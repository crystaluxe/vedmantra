export const metadata = { title: "Vedmantra Support | Account, wallet and live chat" };

const topics = [
  ["Signing in", "Select your country code and enter your 10-digit mobile number. Use the same number as your existing account to see your wallet. If the SMS is delayed, check your signal and wait before trying again."],
  ["Payment missing?", "Refresh Wallet and check Transactions before paying again. If money was debited but the balance is missing, email us with the payment reference, date, amount and device type. Never send a verification code, card details or UPI PIN."],
  ["Resuming a consultation", "Use Pause & recharge from the live chat and return within five minutes. Once a paid session ends, finish reading before closing the chat. The messages cannot be reopened. Session details and transactions remain available."],
  ["Reporting a problem", "Use the report or block controls in chat. For follow-up, include the advisor name and session time in your email. You do not need to share your private conversation or birth details."],
  ["Deleting your account", "Sign in again and open Profile to request account deletion. This affects your shared account and unused balance. If you cannot sign in, email us with the subject Vedmantra account deletion and your registered number including country code. We will verify ownership before processing your request."]
];

export default function Support() {
  return (
    <main style={{maxWidth:720, margin:"0 auto", padding:"32px 18px 124px", color:"#281e0d", lineHeight:1.65}}>
      <section style={{background:"#30230a", color:"white", padding:26, borderRadius:24}}>
        <h1 style={{fontSize:28, fontWeight:700}}>Vedmantra Support</h1>
        <p style={{margin:"8px 0 20px"}}>Need help with your account, wallet or consultation? Email our team.</p>
        <a href="mailto:crystaluxe.company@gmail.com" style={{display:"inline-block", maxWidth:"100%", overflowWrap:"anywhere", background:"#ffda35", color:"#281e0d", borderRadius:16, padding:"12px 16px", fontWeight:600}}>crystaluxe.company@gmail.com</a>
      </section>
      {topics.map(([title, body]) => (
        <section key={title} style={{padding:"20px 4px", borderBottom:"1px solid #decfa9"}}>
          <h2 style={{fontSize:18, fontWeight:700, marginBottom:6}}>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      <p style={{marginTop:20}}><a style={{textDecoration:"underline"}} href="/privacy-policy">Privacy policy</a></p>
    </main>
  );
}
