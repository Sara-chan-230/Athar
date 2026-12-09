import PageShell from "../components/ui/PageShell";

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="06 / Legal"
      title="Terms of use."
      subtitle="Clear guidelines governing donations, beneficiary requests, and participation on Athar."
    >
      <div className="max-w-3xl space-y-8 text-sm leading-relaxed text-[#5d5780] sm:text-base">
        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">1. Platform mission</h2>
          <p className="mt-2">
            Athar provides a direct bridge between donors, local volunteers, and verified
            community relief programs across Morocco.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">2. Account integrity</h2>
          <p className="mt-2">
            When registering as a donor or beneficiary, users agree to provide accurate,
            honest details and keep login credentials confidential.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">3. Direct allocation</h2>
          <p className="mt-2">
            Contributions designated to a specific campaign are allocated directly to that
            regional program without platform deduction fees.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-[#16103a]">4. Respectful conduct</h2>
          <p className="mt-2">
            Abuse, misrepresentation, or unauthorized commercial solicitation may result in
            immediate account suspension.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
