import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { journeyStore, notifyJourney, subscribeJourney } from "../../state/journeyStore";
import { waterAudio } from "../../utils/audio";

/**
 * Sound toggle button — strictly OFF by default.
 */
export default function SoundToggle() {
  const [enabled, setEnabled] = useState(() => journeyStore.soundEnabled);

  useEffect(() => {
    return subscribeJourney(() => {
      setEnabled(journeyStore.soundEnabled);
    });
  }, []);

  const toggle = () => {
    const next = !journeyStore.soundEnabled;
    journeyStore.soundEnabled = next;
    if (next) {
      waterAudio.startAmbient();
      waterAudio.playDrop();
    } else {
      waterAudio.stopAmbient();
    }
    notifyJourney();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Mute ambient water sound" : "Enable calm water sound"}
      className="pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-full border border-lavender/30 bg-night/55 px-4 py-2 text-xs font-medium text-snow backdrop-blur-md transition hover:border-lavender/70 hover:bg-deep/75 focus-visible:outline-2 focus-visible:outline-majorelle"
    >
      {enabled ? (
        <Volume2 size={15} className="text-lavender" aria-hidden="true" />
      ) : (
        <VolumeX size={15} className="text-lavender/70" aria-hidden="true" />
      )}
      <span>{enabled ? "Sound: On" : "Sound: Off"}</span>
    </button>
  );
}
