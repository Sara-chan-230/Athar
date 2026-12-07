import AtharLogo from "../ui/AtharLogo";

interface StaticBackdropProps {
  reason?: "loading" | "fallback" | "reduced-motion";
}

/**
 * Branded atmospheric fallback rendered when WebGL is unavailable
 * or prefers-reduced-motion: reduce is active.
 */
export default function StaticBackdrop({ reason = "fallback" }: StaticBackdropProps) {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-linear-to-b from-night via-deep to-night"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(91,46,229,0.28) 0%, rgba(45,27,105,0.22) 38%, rgba(26,16,51,0.96) 76%)",
        }}
      />
      <div className="relative flex h-full w-full items-center justify-center opacity-85">
        <AtharLogo
          size={reason === "loading" ? 160 : 210}
          className="drop-shadow-[0_0_45px_rgba(91,46,229,0.45)]"
        />
      </div>
    </div>
  );
}
