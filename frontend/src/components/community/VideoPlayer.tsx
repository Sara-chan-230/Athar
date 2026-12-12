import { useRef, useState } from "react";
import { Play } from "lucide-react";

interface VideoPlayerProps {
  src: string;
  poster?: string | null;
  title: string;
}

export default function VideoPlayer({ src, poster, title }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  const play = async () => {
    const video = videoRef.current;
    if (!video) return;
    setStarted(true);
    setFailed(false);
    try {
      await video.play();
    } catch {
      setFailed(true);
    }
  };

  return (
    <figure className="overflow-hidden rounded-[28px] bg-[#12102B]">
      <div className="relative aspect-video">
        <video
          ref={videoRef}
          src={src}
          poster={poster ?? undefined}
          controls={started}
          playsInline
          preload="metadata"
          className="h-full w-full bg-[#12102B] object-cover"
          onError={() => {
            if (started) setFailed(true);
          }}
        />
        {!started && (
          <button
            type="button"
            onClick={() => void play()}
            className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 bg-[#12102B]/25 text-white transition hover:bg-[#12102B]/35"
            aria-label={`Play video: ${title}`}
          >
            <span className="grid size-16 place-items-center rounded-full bg-white text-[#12102B] shadow-lg transition motion-safe:group-hover:scale-105">
              <Play size={22} className="ml-0.5" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium tracking-wide text-white">Play</span>
          </button>
        )}
      </div>
      {failed && (
        <figcaption className="px-4 py-3 text-sm text-[#ffd0c6]">
          This clip could not be played. The poster remains as a preview.
        </figcaption>
      )}
    </figure>
  );
}
