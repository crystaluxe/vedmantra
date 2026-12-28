import {portrait} from "@/lib/portrait.mjs";
import RouteLink from "@/components/RouteLink";
import { directory } from "@/lib/consultants";
import StartChatButton from "@/components/StartChatButton";

export default async function AstrologerProfilePage({ params }) {
  const resolvedParams = await params;
  const astrologerId = Number(resolvedParams.id);

  const astrologer = (await directory()).find(person=>person.id===astrologerId);

  if (!astrologer) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F7EFE4]">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Astrologer Not Found</h1>

          <RouteLink
            href="/"
            className="inline-block mt-4 px-6 py-3 rounded-xl bg-[#24110A] text-white"
          >
            Go Home
          </RouteLink>
        </div>
      </main>
    );
  }


  return (
    <main
      className="vm-panel vm-advisor min-h-screen bg-[#F7EFE4] text-[#1F130D]"
    >
      <div className="max-w-md mx-auto min-h-screen bg-gradient-to-br from-[#FFF8EF] via-[#F7E9D9] to-[#EED8BE]">
        <div className="relative h-[360px] overflow-hidden">
          <img
            src={portrait(astrologer.image, 960)} decoding="async"
            alt={astrologer.name}
            className="w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#1A0E09] via-[#1A0E0920] to-transparent" />

          <div className="absolute top-5 left-4">
            <RouteLink
              href="/"
              className="w-11 h-11 rounded-full bg-white/25 backdrop-blur-xl border border-white/30 flex items-center justify-center text-white text-xl"
            >
              ←
            </RouteLink>
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#E5C8B2] font-semibold">
                  Astrologer
                </p>

                <h1 className="text-4xl font-extrabold tracking-[-0.04em] mt-1">
                  {astrologer.name}
                </h1>
              </div>

              <div
                className={`px-3 py-1 rounded-full text-sm font-bold shadow-lg ${
                  astrologer.online
                    ? "bg-green-500 text-white"
                    : "bg-red-500 text-white"
                }`}
              >
                {astrologer.online ? "Online" : "Offline"}
              </div>
            </div>

            <p className="text-[#E9D4C6] mt-3 text-sm leading-6">
              {astrologer.skills}
            </p>
          </div>
        </div>

        <div className="px-4 -mt-7 relative z-20 pb-40 md:pb-6">
          <div className="bg-white/45 backdrop-blur-2xl border border-white/60 rounded-[34px] p-5 shadow-2xl">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/50 rounded-2xl p-3 border border-white/60">
                <p className="text-2xl font-extrabold">
                  {astrologer.rating}
                </p>

                <p className="text-xs text-[#7A5A45] font-bold mt-1">
                  Rating
                </p>
              </div>

              <div className="bg-white/50 rounded-2xl p-3 border border-white/60">
                <p className="text-2xl font-extrabold">₹{astrologer.price}</p>

                <p className="text-xs text-[#7A5A45] font-bold mt-1">
                  Per Min
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs uppercase tracking-[0.22em] text-[#8A5A35] font-bold mb-3">
                About
              </p>

              <p className="text-[15px] leading-7 text-[#5F483A] font-medium">
                {astrologer.qualification || astrologer.skills}
              </p>
            </div>

          </div>
          <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md border-t border-[#E9D9C4] bg-[#FFF9F0]/95 px-4 py-3 shadow-[0_-6px_24px_rgba(74,16,42,.08)] backdrop-blur-lg md:sticky md:bottom-0 md:mt-8 md:rounded-3xl md:border">
            {astrologer.online ? (
              <StartChatButton rate={astrologer.price} astrologerId={astrologer.id} />
            ) : (
              <button
                disabled
                className="w-full py-4 rounded-2xl bg-gray-400 text-white font-semibold shadow-xl text-lg cursor-not-allowed"
              >
                Currently Offline
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
