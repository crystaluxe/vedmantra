"use client";
import Skeleton from "@/components/Skeleton";
import RouteLink from "@/components/RouteLink";
import {signOut} from "firebase/auth";
import {auth} from "@/lib/firebase";
import WhatsAppAlerts from "@/components/WhatsAppAlerts";
import AccountShell, { MemberBanner } from "@/components/AccountShell";
import { FiArrowRight, FiCreditCard, FiEdit2, FiMessageCircle, FiLogOut, FiSun, FiHelpCircle } from "react-icons/fi";
import { chatRequest } from "@/lib/chat-request";
import { useSiteDialog } from "@/components/DialogProvider";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const { notify } = useSiteDialog();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [chatCount, setChatCount] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("astro-user");

    if (!storedUser) {
      router.push("/login");
      return;
    }

    const parsedUser = JSON.parse(storedUser);
    setUser(parsedUser);
    setNameInput(parsedUser?.name || "");

    if (parsedUser?.id) {
      fetchWallet(parsedUser.id);
      fetchChats(parsedUser.id);
    }
  }, [router]);

  async function fetchWallet(userId) {
    try {
      const res = await fetch(`/api/wallet?userId=${userId}`, {
        cache: "no-store",
      });

      const data = await res.json();

      if (data?.success && data?.wallet) {
        setWalletBalance(Number(data.wallet.balance || 0));
      } else {
        setWalletBalance(0);
      }
    } catch (error) {
      console.error("PROFILE_WALLET_FETCH_ERROR:", error);
      setWalletBalance(0);
    }
  }

  async function fetchChats(userId) {
    try {
      const res = await chatRequest(`/api/chat/history?userId=${userId}`, {
        cache: "no-store",
      });

      const data = await res.json();

      if (data?.success && Array.isArray(data.chats)) {
        setChatCount(data.chats.length);
      } else {
        setChatCount(0);
      }
    } catch (error) {
      console.error("PROFILE_CHAT_FETCH_ERROR:", error);
      setChatCount(0);
    }
  }

  async function saveProfile() {
    if (!nameInput.trim()) {
      await notify("Please enter your name");
      return;
    }

    const updatedUser = {
      ...user,
      name: nameInput.trim(),
    };

    setUser(updatedUser);
    localStorage.setItem("astro-user", JSON.stringify(updatedUser));
    setEditMode(false);
    await notify("Your profile has been updated.", { tone: "success", title: "Profile saved" });
  }

  async function handleLogout() {
    try {
      localStorage.removeItem("vm-customer-session");
      await signOut(auth);
      localStorage.removeItem("astro-user");
      window.location.replace("/login");
    } catch {
      await notify("Could not sign out. Please try again.");
    }
  }

  const name = user?.name || "Vedmantra User";
  const phone = user?.phone || "+91 XXXXX XXXXX";
  const firstLetter = name?.charAt(0)?.toUpperCase() || "V";

  if (!user) return <AccountShell page="/profile"><Skeleton label="Loading account"/></AccountShell>;
  return <AccountShell page="/profile">
    <MemberBanner>
      <div className="identity">
        <span aria-hidden="true">{firstLetter}</span>
        {editMode ? <form onSubmit={e=>{e.preventDefault();saveProfile()}}>
          <label>Display name<input autoFocus value={nameInput} onChange={e=>setNameInput(e.target.value)} placeholder="Enter your name"/></label>
          <button type="submit">Save</button>
          <button type="button" onClick={()=>{setNameInput(user?.name || "");setEditMode(false)}}>Cancel</button>
        </form> : <div>
          <small>Vedmantra member</small>
          <h2>{name}</h2><p>{phone}</p>
          <button onClick={()=>{setNameInput(user?.name || "");setEditMode(true)}}><FiEdit2/> Edit profile</button>
        </div>}
      </div>
    </MemberBanner>
    <div className="member-stats">
      <RouteLink href="/wallet"><FiCreditCard/>Wallet balance<strong>₹{walletBalance}</strong><b>Recharge <FiArrowRight/></b></RouteLink>
      <RouteLink href="/chat"><FiMessageCircle/>Consultations<strong>{chatCount}</strong><b>View chats <FiArrowRight/></b></RouteLink>
    </div>
    <WhatsAppAlerts/>
    <WhatsAppAlerts recovery/>
    <div className="member-links">
      <RouteLink href="/#astrologers"><FiMessageCircle/>Find an astrologer<FiArrowRight/></RouteLink>
      <RouteLink href="/#daily-horoscope"><FiSun/>Daily horoscope<FiArrowRight/></RouteLink>
      <RouteLink href="/support"><FiHelpCircle/>Help & support<FiArrowRight/></RouteLink>
    </div>
    <button className="member-exit" onClick={handleLogout}><FiLogOut/> Sign out</button>
  </AccountShell>;
}
