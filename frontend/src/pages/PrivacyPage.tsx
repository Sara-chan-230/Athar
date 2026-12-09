import PageShell from "../components/ui/PageShell";

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="05 / Legal"
      title="Privacy policy."
      subtitle="How Athar collects, protects, and respects donor, volunteer, and beneficiary information."
    >
      <div className="max-w-3xl space-y-8 text-sm leading-relaxed text-[#5d5780] sm:text-base">
        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">1. Information we collect</h2>
          <p className="mt-2">
            We collect only the details necessary to process contributions, verify
            beneficiary requests, and coordinate local volunteer dispatches—such as your
            name, email address, preferred region, and account role.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">2. Beneficiary dignity</h2>
          <p className="mt-2">
            Personal stories and household locations are generalized at the city level on
            public maps to protect the privacy and safety of every family served.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">3. Zero data resale</h2>
          <p className="mt-2">
            Athar never sells, rents, or trades donor or beneficiary data with external
            advertisers or third-party brokers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">4. Your rights</h2>
          <p className="mt-2">
            You may request access, correction, or deletion of your account information at
            any time by contacting <strong>contact@athar.org</strong>.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
