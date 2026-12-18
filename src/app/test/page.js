import Image from "next/image";
import { FaGooglePlay, FaUsers } from "react-icons/fa";

const title = "Join Vedmantra’s Android test";
const description = "Join our Google Group, then opt in on Google Play to install Vedmantra. For Android users aged 18+ in India.";

export const metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: {
    title, description,
    url: "https://vedmantra.one/test",
    images: ["https://vedmantra.one/icon-512.png"],
  },
};

const steps = [
  {
    title: "Join the tester group",
    text: "Tap “Join group” and confirm. If you see a permission message about conversations, use the Join group button at the top. Then return here.",
    href: "https://groups.google.com/g/vedmantra-android-testers",
    label: "Join Google Group",
    icon: FaUsers,
  },
  {
    title: "Get the Android app",
    text: "Tap “Become a tester” on Google Play, then follow the download link to install Vedmantra.",
    href: "https://play.google.com/apps/testing/in.vedmantra.app",
    label: "Become a tester",
    icon: FaGooglePlay,
  },
];

export default function AndroidTest() {
  return (
    <main className="min-h-screen bg-[#f8f1e7] pb-10 text-[#361524]">
      <header className="bg-[radial-gradient(ellipse_at_top,#811f3d,#420e20)] px-5 pt-7 pb-14 text-center text-white">
        <Image src="/icon-192.png" alt="Vedmantra" width={76} height={76} priority unoptimized className="mx-auto rounded-2xl shadow-lg" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[.18em] text-[#ffda91]">Android · India · 18+</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Test Vedmantra</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#ffedd9]">Use the same Google account for both steps and in the Play Store on your Android phone.</p>
      </header>
      <div className="mx-auto -mt-8 max-w-lg px-4">
        <ol className="space-y-4">
          {steps.map(({ title, text, href, label, icon: Icon }, i) => (
            <li key={href} className="rounded-3xl border border-[#ebdcc7] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-3 text-xl font-bold">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ffedc6] text-base text-[#68142d]">{i + 1}</span>
                {title}
              </h2>
              <p className="my-3 text-sm leading-6 text-[#624e54]">{text}</p>
              <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#68142d] px-3 text-sm font-semibold text-white hover:bg-[#480f20] focus-visible:outline-2 focus-visible:outline-offset-4">
                <Icon aria-hidden="true" size={19} />{label}
              </a>
            </li>
          ))}
        </ol>
        <p className="my-5 text-center text-sm">Already opted in? <a className="font-semibold underline underline-offset-4" href="https://play.google.com/store/apps/details?id=in.vedmantra.app">Install from Google Play</a></p>
        <details className="border-y border-[#ddcdbb] py-4 text-sm leading-6">
          <summary className="cursor-pointer font-semibold">Seeing “App not available”?</summary>
          <p className="mt-2">Open this page in Chrome. Check that the account you joined with matches the one shown on Google Play and that its Play country is India. If you just joined, try step 2 again later.</p>
        </details>
        <footer className="mt-5 text-center text-sm leading-6 text-[#624e54]">
          Please explore the app, stay enrolled for at least 14 days and <a className="underline" href="mailto:crystaluxe.company@gmail.com?subject=Vedmantra%20Android%20feedback">send us feedback</a>.
        </footer>
      </div>
    </main>
  );
}
