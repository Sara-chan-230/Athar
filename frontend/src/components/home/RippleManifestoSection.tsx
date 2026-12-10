const MANIFESTO_WORDS =
  "Generosity is human. Let’s make it go further. Every connection can leave a lasting trace.".split(
    " ",
  );

export default function RippleManifestoSection({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  return (
    <section
      id="ripple-effect"
      className="light-surface relative overflow-hidden bg-white px-[5vw] py-[16vh] text-[#16103a]"
    >
      <div
        data-blob
        aria-hidden="true"
        className="pointer-events-none absolute top-[12%] -right-20 h-[360px] w-[360px] rounded-full bg-[#ffdfd4] opacity-70 blur-[70px]"
      />
      <div
        data-blob
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-24 h-[300px] w-[300px] rounded-full bg-[#e6dfff] opacity-75 blur-[70px]"
      />

      <div className="relative text-[12px] font-medium tracking-[0.2em] text-[#5d5780] uppercase">
        01 / The ripple effect
      </div>

      <p
        id="mf"
        className="relative mt-6 max-w-[18em] text-[clamp(28px,4.6vw,68px)] leading-[1.12] font-medium tracking-[-0.03em] text-[#16103a]"
      >
        {MANIFESTO_WORDS.map((word, idx) => (
          <span key={idx} className={reducedMotion ? "inline" : "mf-w opacity-[0.14]"}>
            {word}
            {idx < MANIFESTO_WORDS.length - 1 ? " " : ""}
          </span>
        ))}
      </p>

      <p
        data-white-reveal
        className="relative mt-7 max-w-[36em] text-base leading-relaxed text-[#5d5780]"
      >
        Athar connects people who need support with people ready to help. Give,
        volunteer, or ask for a hand across communities in Morocco.
      </p>
    </section>
  );
}
