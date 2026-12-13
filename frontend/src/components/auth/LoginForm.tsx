import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import { loginUser, persistAuthUser, type AuthUser } from "../../services/authService";
import { useToast } from "../../context/ToastContext";

function returnPath(state: unknown): string | null {
  if (!state || typeof state !== "object" || !("from" in state)) return null;
  const from = (state as { from?: unknown }).from;
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//")) return null;
  return from;
}

interface LoginFormProps {
  onSwitchToRegister: () => void;
  onFocusField: () => void;
  isTransitioning: boolean;
}

export default function LoginForm({
  onSwitchToRegister,
  onFocusField,
  isTransitioning,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const continueTo = returnPath(location.state);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || isTransitioning) return;
    setError(null);
    setLoading(true);
    try {
      const res = await loginUser({ email, password, remember });
      const sessionUser: AuthUser = res.user ?? {
        full_name: email.split("@")[0] || "Member",
        email,
        role: "helper",
        city: "",
      };
      persistAuthUser(sessionUser, remember);
      toast.success(`Welcome back, ${sessionUser.full_name}`, res.message || `Signed in as ${sessionUser.role}.`);
      if (sessionUser.role === "helper") {
        const donationReturn = continueTo && /^\/donate\/[a-zA-Z0-9-]+(?:\?.*)?$/.test(continueTo)
          ? continueTo
          : "/helper";
        navigate(donationReturn, { replace: true });
        return;
      }
      if (sessionUser.role === "beneficiary") {
        navigate("/beneficiary", { replace: true });
        return;
      }
      if (sessionUser.role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }
      if (sessionUser.role === "distributor") {
        navigate("/distributor", { replace: true });
        return;
      }
      setSuccessMsg(res.message);
      onFocusField();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to sign in.";
      setError(msg);
      toast.error("Sign in failed", msg);
    } finally {
      setLoading(false);
    }
  };

  if (successMsg) {
    return (
      <div className="rounded-3xl border border-[#12102B]/10 bg-[#f7f7fc] p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#5B4BDB]/12 text-[#5B4BDB]">
          <CheckCircle2 size={24} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-2xl font-medium text-[#12102B]">Welcome back</h2>
        <p className="mt-2 text-sm text-[#5d5780]">{successMsg}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/helper"
            className="rounded-full bg-[#FF6B4A] px-6 py-2.5 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105"
          >
            Open Helper Dashboard →
          </Link>
          {continueTo && (
            <Link
              to={continueTo}
              className="rounded-full bg-[#FF6B4A] px-6 py-2.5 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105"
            >
              Continue
            </Link>
          )}
          <Link
            to="/campaigns"
            className={`rounded-full px-6 py-2.5 text-xs font-semibold transition hover:brightness-105 ${
              continueTo
                ? "border border-[#12102B]/18 text-[#12102B]"
                : "bg-[#FF6B4A] text-[#1a0a05]"
            }`}
          >
            Explore Campaigns →
          </Link>
          <Link
            to="/"
            className="rounded-full border border-[#12102B]/18 px-6 py-2.5 text-xs font-medium text-[#12102B] transition hover:border-[#5B4BDB]"
          >
            Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div data-auth-stagger>
        <h1 className="text-[clamp(32px,4vw,44px)] leading-[1.05] font-medium tracking-[-0.03em] text-[#12102B]">
          Welcome back.
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#5d5780]">
          Your journey of impact continues. Sign in to make a difference with Athar.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        {error && (
          <div className="rounded-xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-4 py-2.5 text-xs font-medium text-[#b93822]">
            {error}
          </div>
        )}

        <div data-auth-stagger>
          <label htmlFor="login-email" className="block text-xs font-medium text-[#5d5780]">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onFocus={onFocusField}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.org"
            className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
          />
        </div>

        <div data-auth-stagger>
          <label htmlFor="login-pass" className="block text-xs font-medium text-[#5d5780]">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="login-pass"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onFocus={onFocusField}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-3 pr-11 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#5d5780] transition hover:text-[#12102B]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div data-auth-stagger className="flex items-center justify-between pt-1 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#5d5780]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-4 rounded border-[#12102B]/25 accent-[#5B4BDB]"
            />
            <span>Remember me</span>
          </label>
          <Link
            to="/contact"
            className="font-medium text-[#5B4BDB] transition hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <div data-auth-stagger className="pt-2">
          <button
            type="submit"
            disabled={loading || isTransitioning}
            aria-label={loading ? "Signing in" : undefined}
            onMouseEnter={onFocusField}
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#FF6B4A] px-6 py-3.5 text-sm font-semibold text-[#1a0a05] shadow-[0_12px_28px_-10px_rgba(255,107,74,0.6)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <LoadingSpinner label="Signing in" size="sm" /> : "Sign in →"}
          </button>
        </div>
      </form>

      <p data-auth-stagger className="mt-6 text-center text-xs text-[#5d5780]">
        Don&apos;t have an account?{" "}
        <button
          type="button"
          disabled={isTransitioning}
          onClick={onSwitchToRegister}
          className="cursor-pointer font-semibold text-[#5B4BDB] transition hover:underline disabled:opacity-50"
        >
          Create one
        </button>
      </p>
    </div>
  );
}
