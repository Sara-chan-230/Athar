import { Link } from "react-router-dom";
import PageShell from "../components/ui/PageShell";

export default function AboutPage() {
  return (
    <PageShell
      eyebrow="01 / About Athar"
      title="Leaving a lasting trace across communities."
      subtitle="Athar connects transparent generosity directly with verified local stewards delivering humanitarian aid across Morocco."
    >
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <div className="aspect-[16/10] w-full overflow-hidden rounded-3xl border border-[#16103a]/10 bg-[#efe9ff] lg:col-span-6">
          <img
            src="/images/volunteering.jpg"
            alt="Athar field volunteer handing a support package to a smiling child"
            className="block h-full w-full object-cover object-center"
          />
        </div>

        <div className="space-y-6 lg:col-span-6">
          <h2 className="text-3xl font-medium tracking-tight text-[#16103a]">
            Human presence first, zero intermediaries.
          </h2>
          <p className="text-base leading-relaxed text-[#5d5780]">
            Whether equipping mountain classrooms near Marrakech, supporting pediatric
            clinics in Fès, installing solar drip wells around Agadir, or delivering thermal
            relief parcels in Tangier and Dakhla, Athar keeps every gift traceable from
            donor to doorstep.
          </p>

          <div className="grid grid-cols-3 gap-5 border-t border-[#16103a]/10 pt-6">
            <div>
              <p className="text-3xl font-semibold text-[#16103a]">100%</p>
              <p className="mt-1 text-xs text-[#5d5780]">Direct field reach</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-[#6b4df0]">$0</p>
              <p className="mt-1 text-xs text-[#5d5780]">Platform overhead</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-[#ff6b4a]">890</p>
              <p className="mt-1 text-xs text-[#5d5780]">Verified stewards</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/campaigns"
              className="rounded-full bg-[#ff6b4a] px-6 py-3 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
            >
              Explore Campaigns →
            </Link>
            <Link
              to="/register"
              className="rounded-full border border-[#16103a]/20 px-6 py-3 text-sm font-medium text-[#16103a] transition hover:border-[#6b4df0]"
            >
              Join as Volunteer
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
