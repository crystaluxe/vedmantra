"use client";
import { metric, receipts, checkoutTracker } from "@/lib/metrics";
import WhatsAppAlerts, { WhatsAppPrompt, customerCall } from "@/components/WhatsAppAlerts";
import AccountShell, { MemberBanner } from "@/components/AccountShell";
import { FiArrowRight } from "react-icons/fi";
import { chatRequest } from "@/lib/chat-request";
import { useSiteDialog } from "@/components/DialogProvider";


import { useEffect, useState } from "react";

export default function WalletPage() {
  const { notify } = useSiteDialog();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [returnUrl,setReturnUrl]=useState("/");
  const [seconds,setSeconds]=useState(null);
  useEffect(()=>{
    void customerCall("checkoutTimeouts",{channel:"Website"}).then(({amounts})=>{
      for(const value of amounts)metric("payment_timeout",{value,currency:"INR"});
    }).catch(()=>{});
    const params=new URLSearchParams(window.location.search);
    const id=params.get("chatSessionId"), deadline=Number(params.get("until"));
    if(!/^[1-9]\d*$/.test(id||""))return;
    setReturnUrl("/chat/"+id+(deadline?"?return=1":""));
    if(!deadline)return;
    const tick=()=>setSeconds(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
    tick();const timer=setInterval(tick,1000);return ()=>clearInterval(timer);
  },[]);
  const rechargePlans = [
    { amount: 99 },
    { amount: 199 },
    { amount: 499 },
    { amount: 999 },
  ];

  const getLoggedInUser = () => {
    const userData = localStorage.getItem("astro-user");
    return userData ? JSON.parse(userData) : null;
  };

  const recover = async () => {
    try {
      const response=await chatRequest("/api/payment/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recover:true})});
      const data=await response.json();
      receipts(data.receipts);
      if(data.credited && returnUrl.includes("?return=1")){window.location.replace(returnUrl);return;}
      await fetchWallet();
      await notify(data.credited?"Payment verified. Wallet updated.":"No new captured payment found. Check your bank before paying again.");
    }catch{await notify("Unable to check payments. Please try again.");}
  };
  const fetchWallet = async () => {
    try {
      setLoading(true);

      const user = getLoggedInUser();

      if (!user?.id && !user?.phone) {
        setBalance(0);
        setTransactions([]);
        return;
      }

      const query = user?.id
        ? `userId=${user.id}`
        : `phone=${encodeURIComponent(user.phone)}`;

      const res = await fetch(`/api/wallet?${query}`, {
        cache: "no-store",
      });

      const data = await res.json();

      if (data.success) {
        setBalance(Number(data.wallet?.balance || 0));
        setTransactions(data.wallet?.transactions || []);
      } else {
        setBalance(0);
        setTransactions([]);
      }
    } catch (error) {
      console.error("FETCH_WALLET_ERROR", error);
      setBalance(0);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );

      if (existingScript) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const trackMetaEvent = (eventName, amount) => {
    if (typeof window !== "undefined" && window.fbq) {
      window.fbq("track", eventName, {
        value: amount,
        currency: "INR",
      });
    }
  };

  const handleRecharge = async (amount) => {
    const attempt=window.crypto?.randomUUID?.();
    const analytics=checkoutTracker(amount);
    const track=stage=>{
      analytics(stage);
      if(attempt)void customerCall("checkoutStep",{attempt,amount,channel:"Website",stage}).catch(()=>{});
    };
    try {
      const user = getLoggedInUser();

      if (!user?.id) {
        await notify("Please login again before recharging wallet.");
        return;
      }

      track("Pack selected");
      const loaded = await loadRazorpay();

      if (!loaded) {
        track("Load failed");
        await notify("Razorpay failed to load. Check internet connection.");
        return;
      }

      const res = await chatRequest("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount, userId:user.id,attempt,channel:"Website" }),
      });

      const data = await res.json();

      if (!data.success) {
        track("Order failed");
        await notify("Unable to create payment order");
        return;
      }

      const options = {
        key: data.key,
        amount: data.order.amount,
        currency: "INR",
        name: "Vedmantra",
        description: `Wallet Recharge ₹${amount}`,
        order_id: data.order.id,

        modal:{ondismiss:()=>track("Cancelled")},
        handler: async function (response) {
          track("Verifying");
          try {
          const verifyRes = await chatRequest("/api/payment/verify", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              userId: user.id,
              amount,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyData = await verifyRes.json();

          if (verifyData.success) {
            receipts(verifyData.receipts);
            trackMetaEvent("Purchase", amount);
            if(returnUrl.includes("?return=1")){window.location.replace(returnUrl);return;}
            await notify("Your wallet balance has been updated.", { tone: "success", title: "Recharge successful" });
            fetchWallet();
            const returnChat = new URLSearchParams(window.location.search).get("chatSessionId");
            if (/^[1-9]\d*$/.test(returnChat || "")) window.location.href = `/chat/${returnChat}?resume=1`;
          } else {
            track("Verification failed");
            await notify(verifyData.error || "Payment verification failed.");
          }
          }catch{
            track("Verification failed");
            await notify("Unable to verify. Check your wallet before trying again.");
          }
        },

        prefill: {
          name: user?.name || "Vedmantra User",
          email: user?.email || "support@vedmantra.com",
          contact: user?.phone || "",
        },

        theme: {
          color: "#650D26",
        },
      };

      trackMetaEvent("InitiateCheckout", amount);

      const paymentObject = new window.Razorpay(options);
      paymentObject.on?.("payment.failed",()=>track("Failed"));
      paymentObject.open();
      track("Checkout opened");
    } catch (error) {
      track("Failed");
      console.error("RECHARGE_ERROR", error);
      await notify("Something went wrong while starting recharge.");
    }
  };

  return <AccountShell page="/wallet" back={returnUrl}>
        {seconds!==null && <a href={returnUrl} className="block rounded-xl bg-yellow-200 text-center text-sm py-3 mb-3 font-semibold">
          {seconds>0?`Billing paused · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")} to return`:"Hold expired · Check session details"}
        </a>}
        <MemberBanner>
          <small>Available balance</small>
          <h2>{loading ? "…" : `₹${balance}`}</h2>
          <p>Use your balance for one-on-one chats.</p>
        </MemberBanner>
        {!loading && seconds === null && <WhatsAppPrompt />}
        <div className="plans-head"><h3>Recharge wallet</h3><button onClick={recover}>Check recent payments</button></div>
        <div className="plans">
          {rechargePlans.map((plan) => (
            <button
              key={plan.amount}
              onClick={() => handleRecharge(plan.amount)}
              className="rounded-2xl bg-white p-5 text-left shadow-md border border-[#ead8c2] active:scale-95 transition"
            >
              <p className="text-2xl font-bold text-[#2b1608]">
                ₹{plan.amount} <FiArrowRight/>
              </p>

              <p className="text-sm text-[#7a5a3a] mt-1">
                {plan.amount} wallet credits
              </p>
            </button>
          ))}
        </div>

        {!loading && seconds === null && <WhatsAppAlerts recovery/>}

        <div className="mt-6 rounded-2xl bg-white p-5 border border-[#ead8c2]">
          <h3 className="font-semibold text-[#2b1608]">
            Transactions
          </h3>

          {transactions.length === 0 ? (
            <p className="text-sm text-[#7a5a3a] mt-2">
              No transactions yet. Your recharge history will appear here.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between rounded-xl bg-[#fff8ef] border border-[#f0dec7] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#2b1608]">
                      {txn.type === "DEBIT"
                        ? "Chat Deduction"
                        : txn.razorpayOrderId?.startsWith("manual:") ? "Admin credit" : "Wallet Recharge"}
                    </p>

                    <p className="text-xs text-[#8a6a4a]">
                      {new Date(txn.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-sm font-bold ${
                        txn.type === "DEBIT"
                          ? "text-red-700"
                          : "text-green-700"
                      }`}
                    >
                      {txn.type === "DEBIT" ? "-" : "+"}₹{txn.amount}
                    </p>

                    <p className="text-xs text-[#8a6a4a]">
                      {txn.status || "SUCCESS"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
  </AccountShell>;
}
