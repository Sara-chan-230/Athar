import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  experienceStore,
  notifyExperience,
  subscribeExperience,
} from "../../state/experienceStore";
import { waterAudio } from "../../utils/audio";

export default function SoundToggle() {
  const [enabled, setEnabled] = useState(() => experienceStore.soundEnabled);

  useEffect(() => {
    return subscribeExperience(() => {
      setEnabled(experienceStore.soundEnabled);
    });
  }, []);

  const toggle = () => {
    const next = !experienceStore.soundEnabled;
    experienceStore.soundEnabled = next;
    if (next) {
      waterAudio.startAmbient();
      waterAudio.playDrop();
    } else {
      waterAudio.stopAmbient();
    }
    notifyExperience();
  };

  return (
    <button
      type="button"
      data-cursor-hover
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Mute ambient sound" : "Enable ambient sound"}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#16103a]/12 bg-[#f7f7fc] px-3 py-2 text-xs font-medium text-[#16103a] transition hover:border-[#5b2ee5]/40 hover:bg-[#efe9ff]/60"
    >
      {enabled ? (
        <Volume2 size={14} className="text-[#ff6b4a]" aria-hidden="true" />
      ) : (
        <VolumeX size={14} className="text-[#5d5780]" aria-hidden="true" />
      )}
      <span>{enabled ? "On" : "Audio"}</span>
    </button>
  );
}
