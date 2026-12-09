import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff, LogIn } from "lucide-react";
import PageShell from "../components/ui/PageShell";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLoggedIn(true);
  };

  return (
    <PageShell
      eyebrow="07 / Account"
      title="Welcome back."
      subtitle="Sign in to track your contributions, volunteer dispatches, or beneficiary updates."
    >
      <div className="mx-auto max-w-md">
        {loggedIn ? (
          <div className="rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc] p-8 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#efe9ff] text-[#6b4df0]">
              <CheckCircle2 size={24} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-2xl font-medium text-[#16103a]">Signed in</h2>
            <p className="mt-2 text-sm text-[#5d5780]">
              Welcome back, <strong>{email}</strong>.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                to="/campaigns"
                className="rounded-full bg-[#ff6b4a] px-6 py-2.5 text-xs font-semibold text-[#1a0a05]"
              >
                Explore Campaigns
              </Link>
              <Link
                to="/"
                className="rounded-full border border-[#16103a]/18 px-6 py-2.5 text-xs font-medium text-[#16103a]"
              >
                Home
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-[#16103a]/10 bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#5d5780]">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
                className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
              />
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-xs font-medium text-[#5d5780]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-pass"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 pr-11 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#5d5780] hover:text-[#16103a]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#16103a] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#6b4df0]"
            >
              <LogIn size={16} aria-hidden="true" />
              <span>Sign In</span>
            </button>

            <p className="pt-2 text-center text-xs text-[#5d5780]">
              New to Athar?{" "}
              <Link to="/register" className="font-semibold text-[#6b4df0] underline">
                Create an account
              </Link>
            </p>
          </form>
        )}
      </div>
    </PageShell>
  );
}
