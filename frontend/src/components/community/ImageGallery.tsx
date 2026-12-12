import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface ImageGalleryProps {
  images: string[];
  alts: string[];
}

export default function ImageGallery({ images, alts }: ImageGalleryProps) {
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowRight") {
        setActive((index) => (index === null ? index : (index + 1) % images.length));
      }
      if (event.key === "ArrowLeft") {
        setActive((index) =>
          index === null ? index : (index - 1 + images.length) % images.length,
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, images.length]);

  if (images.length === 0) return null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {images.map((src, index) => {
          const alt = alts[index] || `Gallery image ${index + 1}`;
          return (
            <li
              key={`${src}-${index}`}
              className={index === 0 ? "col-span-2 row-span-2" : undefined}
            >
              <button
                type="button"
                onClick={() => setActive(index)}
                className="group relative h-full w-full cursor-pointer overflow-hidden rounded-[22px] bg-[#f7f7fc] text-left"
                aria-label={`View image ${index + 1} of ${images.length}: ${alt}`}
              >
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={`w-full object-cover motion-safe:transition motion-safe:duration-700 motion-safe:group-hover:scale-[1.04] ${
                    index === 0 ? "aspect-[4/3] sm:aspect-auto sm:h-full sm:min-h-[280px]" : "aspect-square"
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ul>

      {active !== null && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-8">
          <button
            type="button"
            className="absolute inset-0 cursor-pointer bg-[#12102B]/88"
            aria-label="Close image viewer"
            onClick={() => setActive(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative z-10 flex w-full max-w-5xl flex-col items-center"
          >
            <div className="mb-4 flex w-full items-center justify-between text-white">
              <p id={titleId} className="text-sm text-white/80">
                {active + 1} / {images.length}
              </p>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close image viewer"
                className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white hover:text-[#12102B]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <img
              src={images[active]}
              alt={alts[active] || `Gallery image ${active + 1}`}
              className="max-h-[72vh] w-auto max-w-full rounded-2xl object-contain"
            />
            {alts[active] && (
              <p className="mt-4 max-w-2xl text-center text-sm text-white/75">{alts[active]}</p>
            )}
            {images.length > 1 && (
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setActive((index) =>
                      index === null ? index : (index - 1 + images.length) % images.length,
                    )
                  }
                  aria-label="Previous image"
                  className="grid size-11 cursor-pointer place-items-center rounded-full bg-white text-[#12102B] transition hover:bg-[#FF6B4A]"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActive((index) => (index === null ? index : (index + 1) % images.length))
                  }
                  aria-label="Next image"
                  className="grid size-11 cursor-pointer place-items-center rounded-full bg-white text-[#12102B] transition hover:bg-[#FF6B4A]"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
