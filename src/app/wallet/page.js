"use client";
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
    try {
      const user = getLoggedInUser();

      if (!user?.id) {
        await notify("Please login again before recharging wallet.");
        return;
      }

      const loaded = await loadRazorpay();

      if (!loaded) {
        await notify("Razorpay failed to load. Check internet connection.");
        return;
      }

      const res = await chatRequest("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount, userId:user.id }),
      });

      const data = await res.json();

      if (!data.success) {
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

        handler: async function (response) {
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
            trackMetaEvent("Purchase", amount);
            if(returnUrl.includes("?return=1")){window.location.replace(returnUrl);return;}
            await notify("Your wallet balance has been updated.", { tone: "success", title: "Recharge successful" });
            fetchWallet();
            const returnChat = new URLSearchParams(window.location.search).get("chatSessionId");
            if (/^[1-9]\d*$/.test(returnChat || "")) window.location.href = `/chat/${returnChat}?resume=1`;
          } else {
            await notify(verifyData.error || "Payment verification failed.");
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
      paymentObject.open();
    } catch (error) {
      console.error("RECHARGE_ERROR", error);
      await notify("Something went wrong while starting recharge.");
    }
  };

  return (
    <main className="vm-panel vm-wallet min-h-screen bg-[#f8efe3] px-5 py-6">
      <div className="max-w-md mx-auto">
        {seconds!==null && <a href={returnUrl} className="block rounded-xl bg-yellow-200 text-center text-sm py-3 mb-3 font-semibold">
          {seconds>0?`Billing paused · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")} to return`:"Hold expired · Check session details"}
        </a>}
        <div className="flex items-center justify-between mb-6">
          <a href={returnUrl} className="text-sm text-[#5b3215]">← {returnUrl==="/"?"Back":"Return to chat"}</a>

          <h1 className="text-xl font-semibold text-[#2b1608]">
            Wallet
          </h1>

          <div className="w-10" />
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-[#4b250c] to-[#9b5a20] text-white p-6 shadow-xl mb-6">
          <p className="text-sm opacity-80">Available Balance</p>

          <h2 className="text-4xl font-bold mt-2">
            {loading ? "..." : `₹${balance}`}
          </h2>

          <p className="text-sm mt-3 opacity-90">
            Use wallet balance to chat with astrologers.
          </p>
        </div>

        <h3 className="text-lg font-semibold text-[#2b1608] mb-3">
          Recharge Wallet
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <button className="col-span-2 rounded-xl bg-white p-3" onClick={recover}>Check recent payments</button>
          {rechargePlans.map((plan) => (
            <button
              key={plan.amount}
              onClick={() => handleRecharge(plan.amount)}
              className="rounded-2xl bg-white p-5 text-left shadow-md border border-[#ead8c2] active:scale-95 transition"
            >
              <p className="text-2xl font-bold text-[#2b1608]">
                ₹{plan.amount}
              </p>

              <p className="text-sm text-[#7a5a3a] mt-1">
                {plan.amount} wallet credits
              </p>
            </button>
          ))}
        </div>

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
                        : "Wallet Recharge"}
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
      </div>
    </main>
  );
}
