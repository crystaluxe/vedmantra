import AdChoice from "@/components/AdChoice";
export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen vm-policy text-[#281e0d] px-6 py-16">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-light mb-8">
          Privacy Policy
        </h1>

        <div className="space-y-6 text-[#61553d] leading-8">
          <p>
            Vedmantra values your privacy and is committed to protecting your
            personal information.
          </p>

          <h2 className="text-xl text-[#342103]">Optional WhatsApp alerts</h2>
          <p>If you opt in, we use your verified phone number to send service notifications through Crystaluxe’s SuperTalk and WhatsApp (Meta). Customers can receive recharge confirmations and chat join alerts. Astrologers can receive new consultation requests. The messages do not contain wallet amounts, birth details or chat content. Turn alerts off in your website profile or astrologer inbox. We keep a delivery queue for up to 30 days.</p>
          <p>If you choose “Agree &amp; enable WhatsApp” at signup or enable recharge reminders in My Account, we may send a marketing reminder after 15 minutes of inactivity. We use checkout activity and payment status to limit reminders to one per 24 hours across devices. Manage reminders and service alerts independently in My Account.</p>

          <h2 className="text-xl text-[#342103]">Live consultations</h2>
          <p>We temporarily store messages to deliver new paid consultations. When the session ends, messages are deleted from the active database. You can finish reading delivered messages until you leave or reload the chat screen. Backup copies may remain until they expire. Session details, transaction records, ratings and report identifiers remain available separately. Earlier and free-only conversations may still have readable history.</p>

          <h2 className="text-xl text-[#342103]">Information We Collect</h2>

          <ul className="list-disc pl-6">
            <li>Name</li>
            <li>Phone Number</li>
            <li>Email Address</li>
            <li>Birth Details for Astrology Services</li>
            <li>Payment Information</li>
          </ul>

          <h2 className="text-xl text-[#342103]">How We Use Information</h2>

          <ul className="list-disc pl-6">
            <li>To provide astrology services</li>
            <li>To improve customer experience</li>
            <li>To process payments</li>
            <li>To communicate updates and offers</li>
          </ul>

          <h2 className="text-xl text-[#342103]">Data Security</h2>

          <p>
            We implement appropriate security measures to safeguard your
            personal information.
          </p>

          <h2 id="ad-settings" className="scroll-mt-24 text-xl text-[#342103]">Advertising on the website</h2>
          <p>On eligible pages, Meta Pixel uses cookies to measure and improve our ads. For visitors identified as being in India, measurement is on by default unless you turn it off or your browser sends Global Privacy Control. Elsewhere, including when location is unknown, it stays off until you allow it. We estimate country on our server using your IP address and GeoLite2 data created by <a href="https://www.maxmind.com" className="underline">MaxMind</a>.</p>
          <p>When measurement is on, Meta receives browser and device identifiers, IP address, page URLs, signups, checkout events and successful recharge amounts for ad attribution and audience measurement. This choice is separate from WhatsApp alerts. Turning it off stops future Pixel events in this browser.</p>
          <AdChoice/>
          <h2 className="text-xl text-[#342103]">Third Party Services</h2>

          <p>
            We use Google Analytics for Firebase and Google Analytics on the website to measure signups, checkout progress, wallet recharge amounts and connected consultations. Google processes device and usage information, including app or browser identifiers. Custom analytics events exclude phone numbers, names, chat messages, birth details and payment credentials.
          </p>
          <p>
            We may use trusted third-party providers for payments, analytics,
            and communications.
          </p>
        </div>
      </div>
    </div>
  );
}