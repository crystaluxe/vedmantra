import { Suspense } from "react";
import { FiArrowLeft, FiBookOpen, FiMessageCircle, FiStar } from "react-icons/fi";
import { portrait } from "@/lib/portrait.mjs";
import { profileFor } from "@/lib/advisor-profiles.mjs";
import { directory, completedConsultations } from "@/lib/consultants";
import RouteLink from "@/components/RouteLink";
import StartChatButton from "@/components/StartChatButton";
import "./profile.css";

async function Completed({id}) {
  const count = await completedConsultations(id);
  if (count == null || count < 1) return null;
  return <span><FiMessageCircle/>{count.toLocaleString("en-IN")} completed {count===1?"chat":"chats"}</span>;
}

export default async function AstrologerProfilePage({params}) {
  const id = Number((await params).id);
  const advisor = (await directory()).find(person => person.id === id);
  if (!advisor) return <main className="vm-panel text-center">
    <h1 className="text-2xl font-bold">Astrologer not found</h1>
    <RouteLink href="/#astrologers">Browse astrologers</RouteLink>
  </main>;

  const copy = profileFor(advisor);
  const skills = advisor.skills?.split(",").map(s=>s.trim()).filter(Boolean) || [];
  return <main className="vm-panel vm-advisor">
    <div className="mx-auto">
      <div className="vm-portrait">
        {advisor.image && <img src={portrait(advisor.image,960)} alt={advisor.name} fetchPriority="high"/>}
        <RouteLink href="/#astrologers" aria-label="Back to astrologers"><FiArrowLeft/></RouteLink>
        <span data-online={!!advisor.online}>{advisor.online ? "Online" : "Offline"}</span>
      </div>
      <article className="vm-bio">
        <p className="vm-kicker">Vedmantra astrologer</p>
        <h1>{advisor.name}</h1>
        <div className="vm-figures">
          {advisor.rating>0 && advisor.rating<=5 && <span><FiStar/>{Number(advisor.rating).toFixed(1)} / 5</span>}
          <Suspense fallback={null}><Completed id={id}/></Suspense>
          <span>₹{advisor.price}/min</span>
        </div>
        <ul aria-label="Specialties">{skills.map((s,i)=><li key={i}>{s}</li>)}</ul>
        {copy && <>
          <h2>{copy.focus}</h2>
          <p>{copy.about}</p>
        </>}
        {advisor.qualification && <p className="vm-credential"><FiBookOpen/> {advisor.qualification}</p>}
        {copy && <>
          <aside>
            <h3><FiMessageCircle/> A question you could ask</h3>
            <blockquote>“{copy.question}”</blockquote>
          </aside>
          <p className="vm-prep"><strong>Before your chat</strong> {copy.tip}</p>
        </>}
        <div className="vm-consult">
          {advisor.online
            ? <StartChatButton rate={advisor.price} astrologerId={advisor.id}/>
            : <button disabled className="w-full py-4 rounded-2xl bg-stone-200 font-semibold">Currently offline</button>}
        </div>
      </article>
    </div>
  </main>;
}
