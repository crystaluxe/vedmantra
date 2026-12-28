"use client";

import { FiCreditCard,FiUser } from "react-icons/fi";
import { useEffect, useState } from "react";

export default function HomeWalletBalance() {
  const [balance, setBalance] = useState(0);
  const [isSignedIn, setIsSignedIn] = useState(false);

  const fetchWallet = async () => {
    try {
      const userData = localStorage.getItem("astro-user");

      if (!userData) {
        setIsSignedIn(false);
        setBalance(0);
        return;
      }

      const user = JSON.parse(userData);
      setIsSignedIn(Boolean(user?.id || user?.phone));

      const userId = user?.id;
      const phone = user?.phone;

      if (!userId && !phone) {
        setBalance(0);
        return;
      }

      const query = userId
        ? `userId=${userId}`
        : `phone=${encodeURIComponent(phone)}`;

      const res = await fetch(`/api/wallet?${query}`, {
        cache: "no-store",
      });

      const data = await res.json();

      console.log("HOME WALLET RESPONSE:", data);

      if (data.success) {
        const currentBalance =
          data?.wallet?.balance ??
          data?.balance ??
          user?.wallet?.balance ??
          0;

        setBalance(Number(currentBalance));
      } else {
        setBalance(0);
      }
    } catch (error) {
      setIsSignedIn(false);
      console.error("HOME_WALLET_ERROR", error);
      setBalance(0);
    }
  };

  useEffect(() => {
    fetchWallet();

    const interval = setInterval(fetchWallet, 5000);

    window.addEventListener("vm-customer-ready",fetchWallet);
    return () => {
      window.removeEventListener("vm-customer-ready",fetchWallet);
      clearInterval(interval);
    };
  }, []);

  return isSignedIn
    ? <a href="/wallet" data-signed-in aria-label={`Wallet ₹${balance}`}><FiCreditCard/> ₹{balance}</a>
    : <a href="/login"><FiUser/> Sign in</a>;
}
