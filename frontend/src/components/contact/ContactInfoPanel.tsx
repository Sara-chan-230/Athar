import { ArrowUpRight, Clock3, Mail, MapPin } from "lucide-react";

export default function ContactInfoPanel() {
  return (
    <aside className="relative isolate flex min-h-[480px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#12102B] p-7 text-white sm:p-9 lg:col-span-5">
      <img
        src="/images/volunteering.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-br from-[#12102B]/75 via-[#12102B]/60 to-[#5B4BDB]/70"
        aria-hidden="true"
      />

      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#d4cff0] uppercase">
          A direct line to Athar
        </p>
        <h2 className="mt-5 max-w-sm text-[clamp(30px,3.8vw,46px)] leading-[1.05] font-medium tracking-[-0.03em]">
          Good things begin with a conversation.
        </h2>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80 sm:text-base">
          Tell us what you need, what you can offer, or what you hope to build with your community.
        </p>
      </div>

      <div className="mt-10 space-y-5">
        <a
          href="mailto:contact@athar.org"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm transition hover:bg-white/15"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#FF6B4A] text-[#1a0a05]">
              <Mail size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold tracking-[0.16em] text-white/65 uppercase">
                Email us
              </span>
              <span className="mt-1 block truncate text-sm font-medium sm:text-base">
                contact@athar.org
              </span>
            </span>
          </span>
          <ArrowUpRight
            size={18}
            className="shrink-0 text-white/70 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </a>

        <div className="flex items-start gap-3 px-1 text-sm leading-relaxed text-white/80">
          <MapPin size={17} className="mt-0.5 shrink-0 text-[#FF6B4A]" aria-hidden="true" />
          <span>Tangier · Fès · Marrakech · Agadir · Dakhla</span>
        </div>
        <div className="flex items-center gap-3 px-1 text-xs text-white/65">
          <Clock3 size={15} className="text-[#FF6B4A]" aria-hidden="true" />
          <span>We usually reply within 1–2 business days.</span>
        </div>
      </div>
    </aside>
  );
}
