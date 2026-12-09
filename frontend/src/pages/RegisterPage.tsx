import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, HandHeart, UserPlus, Users } from "lucide-react";
import PageShell from "../components/ui/PageShell";

type AccountRole = "donor" | "beneficiary";

export default function RegisterPage() {
  const [role, setRole] = useState<AccountRole>("donor");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Marrakech");
  const [password, setPassword] = useState("");
  const [needNote, setNeedNote] = useState("");
  const [registered, setRegistered] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setRegistered(true);
  };

  return (
    <PageShell
      eyebrow="08 / Register"
      title="Join the Athar network."
      subtitle="Choose whether you are joining as a donor ready to support campaigns or as a beneficiary seeking community aid."
    >
      <div className="mx-auto max-w-xl">
        {registered ? (
          <div className="rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc] p-8 text-center sm:p-10">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#efe9ff] text-[#6b4df0]">
              <CheckCircle2 size={24} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-2xl font-medium text-[#16103a]">
              Account created as {role === "donor" ? "Donor" : "Beneficiary"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5d5780]">
              Welcome, <strong>{fullName}</strong> ({city}).{" "}
              {role === "donor"
                ? "You can now support campaigns and follow real-time field progress."
                : "A regional Athar steward will review your intake request within 24–48 hours."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                to={role === "donor" ? "/campaigns" : "/"}
                className="rounded-full bg-[#ff6b4a] px-6 py-2.5 text-xs font-semibold text-[#1a0a05]"
              >
                {role === "donor" ? "Explore Campaigns →" : "Return Home"}
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-[#16103a]/18 px-6 py-2.5 text-xs font-medium text-[#16103a]"
              >
                Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-[#16103a]/10 bg-white p-6 shadow-sm sm:p-8"
          >
            {/* Role Selector: Donor vs Beneficiary */}
            <div>
              <label className="block text-xs font-semibold tracking-wider text-[#5d5780] uppercase">
                Choose your account type
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setRole("donor")}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left transition ${
                    role === "donor"
                      ? "border-[#6b4df0] bg-[#efe9ff]/60 text-[#16103a]"
                      : "border-[#16103a]/12 bg-[#f7f7fc] text-[#5d5780] hover:border-[#6b4df0]/50"
                  }`}
                >
                  <HandHeart
                    size={20}
                    className={role === "donor" ? "text-[#6b4df0]" : "text-[#5d5780]"}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#16103a]">Donor</p>
                    <p className="mt-0.5 text-xs text-[#5d5780]">
                      Give directly or volunteer with regional stewards.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("beneficiary")}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left transition ${
                    role === "beneficiary"
                      ? "border-[#ff6b4a] bg-[#ff6b4a]/10 text-[#16103a]"
                      : "border-[#16103a]/12 bg-[#f7f7fc] text-[#5d5780] hover:border-[#ff6b4a]/60"
                  }`}
                >
                  <Users
                    size={20}
                    className={role === "beneficiary" ? "text-[#ff6b4a]" : "text-[#5d5780]"}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#16103a]">Beneficiary</p>
                    <p className="mt-0.5 text-xs text-[#5d5780]">
                      Request relief, education kits, medical, or water aid.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-[#5d5780]">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nadia El Fassi"
                  className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                />
              </div>
              <div>
                <label htmlFor="reg-city" className="block text-xs font-medium text-[#5d5780]">
                  City / Region
                </label>
                <select
                  id="reg-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                >
                  <option>Tangier</option>
                  <option>Fès</option>
                  <option>Marrakech</option>
                  <option>Agadir</option>
                  <option>Dakhla</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#5d5780]">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.org"
                  className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                />
              </div>
              <div>
                <label htmlFor="reg-pass" className="block text-xs font-medium text-[#5d5780]">
                  Password
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                />
              </div>
            </div>

            {role === "beneficiary" && (
              <div>
                <label htmlFor="reg-need" className="block text-xs font-medium text-[#5d5780]">
                  Describe the assistance needed
                </label>
                <textarea
                  id="reg-need"
                  rows={3}
                  required
                  value={needNote}
                  onChange={(e) => setNeedNote(e.target.value)}
                  placeholder="Emergency family support, school supplies, medical clinic access, or clean water..."
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                />
              </div>
            )}

            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#16103a] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#6b4df0]"
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>
                Register as {role === "donor" ? "Donor" : "Beneficiary"}
              </span>
            </button>

            <p className="text-center text-xs text-[#5d5780]">
              Already registered?{" "}
              <Link to="/login" className="font-semibold text-[#6b4df0] underline">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </PageShell>
  );
}
