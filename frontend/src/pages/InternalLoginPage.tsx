import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import gsap from "gsap";
import AtharLogo from "../components/ui/AtharLogo";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";
import {
  isInternalAuthPreview,
  loginInternalUser,
  persistAuthUser,
  requestInternalPasswordReset,
} from "../services/authService";
import { useToast } from "../context/ToastContext";
import "./internal-login.css";

type InternalLoginMode = "login" | "recovery";

function getAccessIssue(state: unknown): string | null {
  if (!state || typeof state !== "object" || !("accessIssue" in state)) return null;
  const issue = (state as { accessIssue?: unknown }).accessIssue;
  return typeof issue === "string" ? issue : null;
}

export default function InternalLoginPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<InternalLoginMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const accessIssue = getAccessIssue(location.state);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion) return;

    const context = gsap.context(() => {
      const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });
      entrance
        .fromTo("[data-auth-brand]", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45 })
        .fromTo(
          ".ia-scene-ring",
          { scale: 0.86, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.8, stagger: 0.1 },
          "-=0.25",
        )
        .fromTo(
          ".ia-scene-core",
          { scale: 0.78, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.75, ease: "back.out(1.25)" },
          "-=0.55",
        )
        .fromTo(
          ".ia-story-copy",
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.08 },
          "-=0.4",
        )
        .fromTo(
          ".ia-auth-panel",
          { x: 22, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.7 },
          "-=0.45",
        );
    }, root);

    return () => context.revert();
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const panel = rootRef.current?.querySelector(".ia-auth-panel");
    if (!panel || reducedMotion) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        ".ia-form-content",
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.32, stagger: 0.035, ease: "power2.out" },
      );
    }, panel);

    return () => context.revert();
  }, [mode, reducedMotion]);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reducedMotion || !sceneRef.current || !window.matchMedia("(pointer: fine)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const moveX = (event.clientX - bounds.left - bounds.width / 2) * 0.012;
    const moveY = (event.clientY - bounds.top - bounds.height / 2) * 0.01;
    gsap.to(sceneRef.current, { x: moveX, y: moveY, duration: 0.7, ease: "power3.out", overwrite: "auto" });
  };

  const handlePointerLeave = () => {
    if (sceneRef.current && !reducedMotion) {
      gsap.to(sceneRef.current, { x: 0, y: 0, duration: 0.8, ease: "power3.out", overwrite: "auto" });
    }
  };

  const switchMode = (nextMode: InternalLoginMode) => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === "recovery") {
        const msg = await requestInternalPasswordReset(email.trim());
        setNotice(msg);
        toast.info("Recovery requested", msg);
        return;
      }

      const result = await loginInternalUser({ email: email.trim(), password, remember });
      if (!result.user) {
        throw new Error("We couldn't verify this account for internal access. Contact support.");
      }
      persistAuthUser(result.user, remember);
      toast.success(`Signed in as ${result.user.full_name}`, `Entering ${result.user.role} portal.`);
      navigate(result.user.role === "admin" ? "/admin" : "/distributor", { replace: true });
    } catch (reason) {
      const msg = reason instanceof Error ? reason.message : "Unable to continue. Please try again.";
      setError(msg);
      toast.error("Internal sign in failed", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ia-page" ref={rootRef}>
      <section
        className="ia-story"
        aria-label="Athar internal operations"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <Link to="/" className="ia-brand ia-brand-light" aria-label="Athar home" data-auth-brand>
          <AtharLogo size={36} variant="light" />
          <span>athar</span>
        </Link>

        <div className="ia-scene" ref={sceneRef} aria-hidden="true">
          <div className="ia-scene-glow" />
          <div className="ia-scene-ring ia-scene-ring-outer" />
          <div className="ia-scene-ring ia-scene-ring-middle" />
          <div className="ia-scene-ring ia-scene-ring-inner" />
          <div className="ia-scene-core">
            <span className="ia-scene-core-light" />
            <span className="ia-scene-core-dot" />
          </div>
          <span className="ia-particle ia-particle-one" />
          <span className="ia-particle ia-particle-two" />
          <span className="ia-particle ia-particle-three" />
          <span className="ia-particle ia-particle-four" />
          <span className="ia-particle ia-particle-five" />
          <span className="ia-particle ia-particle-six" />
        </div>

        <div className="ia-story-copy">
          <p className="ia-eyebrow">BEHIND EVERY IMPACT</p>
          <h1>Every action creates an impact.</h1>
          <p className="ia-story-description">
            Behind every donation, every delivery, and every helping hand, there is a team making a difference.
          </p>
        </div>

        <div className="ia-story-footer">
          <span className="ia-story-footer-mark" aria-hidden="true" />
          <span>For the people who keep care moving.</span>
          <span className="ia-story-footer-label">ATHAR · INTERNAL OPERATIONS</span>
        </div>
      </section>

      <section className="ia-auth-panel" aria-label="Internal account sign in">
        <div className="ia-auth-content">
          <Link to="/" className="ia-brand ia-brand-dark" aria-label="Athar home">
            <AtharLogo size={32} />
            <span>athar</span>
          </Link>

          <div className="ia-auth-heading ia-form-content">
            <p className="ia-eyebrow ia-eyebrow-purple">INTERNAL ACCESS</p>
            <h2>{mode === "login" ? "Welcome back." : "Reset your password."}</h2>
            <p>
              {mode === "login"
                ? "Sign in to continue making an impact."
                : "Enter your work email and we’ll explain the next steps for recovering access."}
            </p>
          </div>

          {accessIssue && mode === "login" && (
            <div className="ia-message ia-message-notice" role="status">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{accessIssue}</span>
            </div>
          )}
          {error && <div className="ia-message ia-message-error" role="alert">{error}</div>}
          {notice && (
            <div className="ia-message ia-message-success" role="status">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          {!notice && (
            <form className="ia-form" onSubmit={handleSubmit}>
              <div className="ia-field ia-form-content">
                <label htmlFor="internal-email">Work email address</label>
                <div className="ia-input-wrap">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="internal-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@athar.org"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              {mode === "login" && (
                <>
                  <div className="ia-field ia-form-content">
                    <label htmlFor="internal-password">Password</label>
                    <div className="ia-input-wrap">
                      <LockKeyhole size={17} aria-hidden="true" />
                      <input
                        id="internal-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        disabled={loading}
                      />
                      <button
                        className="ia-password-toggle"
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <div className="ia-form-options ia-form-content">
                    <label className="ia-remember">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                        disabled={loading}
                      />
                      <span>Remember me</span>
                    </label>
                    <button className="ia-text-button" type="button" onClick={() => switchMode("recovery")}>
                      Forgot password?
                    </button>
                  </div>
                </>
              )}

              <button className="ia-submit ia-form-content" type="submit" disabled={loading} aria-label={loading ? (mode === "login" ? "Signing in" : "Sending recovery request") : undefined}>
                {loading ? (
                  <LoadingSpinner label={mode === "login" ? "Signing in" : "Sending recovery request"} size="sm" />
                ) : (
                  <>
                    {mode === "login" ? "Sign In to Athar" : "Send Recovery Link"}
                    <ArrowRight size={17} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}

          {notice && mode === "recovery" && (
            <button className="ia-back-button ia-form-content" type="button" onClick={() => switchMode("login")}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to login
            </button>
          )}
          {!notice && mode === "recovery" && (
            <button className="ia-back-button ia-form-content" type="button" onClick={() => switchMode("login")}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to login
            </button>
          )}

          <div className="ia-security-note ia-form-content">
            <LockKeyhole size={15} aria-hidden="true" />
            <span>Access is intended for authorized Athar administrators and distributors.</span>
          </div>

          {isInternalAuthPreview() && (
            <p className="ia-preview-note">
              Local development preview: sign-in is simulated and does not provide production security.
            </p>
          )}
        </div>

        <footer className="ia-panel-footer">
          <span>© {new Date().getFullYear()} Athar</span>
          <span>Internal operations</span>
        </footer>
      </section>
    </main>
  );
}
