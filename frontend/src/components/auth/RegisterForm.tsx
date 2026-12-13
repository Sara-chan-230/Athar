import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { CheckCircle2, Eye, EyeOff, Upload } from "lucide-react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import {
  persistAuthUser,
  registerUser,
  type HelperType,
  type UserRole,
} from "../../services/authService";
import AccountTypeSelector from "./AccountTypeSelector";
import BeneficiaryFields from "./BeneficiaryFields";
import HelperFields from "./HelperFields";
import { useToast } from "../../context/ToastContext";

interface RegisterFormProps {
  selectedRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onSwitchToLogin: () => void;
  onFocusField: () => void;
  isTransitioning: boolean;
  reducedMotion: boolean;
}

export default function RegisterForm({
  selectedRole,
  onRoleChange,
  onSwitchToLogin,
  onFocusField,
  isTransitioning,
  reducedMotion,
}: RegisterFormProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const from = location.state && typeof location.state === "object" && "from" in location.state
    ? (location.state as { from?: unknown }).from
    : null;
  const donationReturn = typeof from === "string" &&
    /^\/donate\/[a-zA-Z0-9-]+(?:\?.*)?$/.test(from)
      ? from
      : null;
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Marrakech");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Helper fields
  const [helperType, setHelperType] = useState<HelperType>("individual");
  const [organizationName, setOrganizationName] = useState("");
  const [bio, setBio] = useState("");

  // Beneficiary fields
  const [address, setAddress] = useState("");
  const [householdSize, setHouseholdSize] = useState("4");
  const [situation, setSituation] = useState("");
  const [nationalId, setNationalId] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const roleFieldsWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = roleFieldsWrapRef.current;
    if (!wrap || reducedMotion) return;
    const targets = wrap.querySelectorAll("[data-role-field]");
    if (targets.length === 0) return;

    gsap.fromTo(
      targets,
      { y: 14, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.35,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform,opacity",
      },
    );
  }, [selectedRole, helperType, reducedMotion]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.full_name = "Enter your full name.";
    if (!email.includes("@")) next.email = "Enter a valid email address.";
    if (password.length < 8) next.password = "Password must be at least 8 characters.";
    if (password !== confirmPassword) next.confirm_password = "Passwords do not match.";
    if (phone.trim().length < 6) next.phone = "Enter a valid phone number.";

    if (selectedRole === "helper" && helperType === "organization" && !organizationName.trim()) {
      next.organization_name = "Organization name is required.";
    }
    if (selectedRole === "beneficiary") {
      if (!address.trim()) next.address = "Address is required.";
      if (!householdSize || Number(householdSize) < 1) {
        next.household_size = "Enter household size.";
      }
      if (!situation.trim()) next.situation = "Please describe your situation.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || isTransitioning) return;
    setApiError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const res =
        selectedRole === "helper"
          ? await registerUser({
              role: "helper",
              full_name: fullName,
              email,
              password,
              phone,
              city,
              avatar,
              helper_type: helperType,
              organization_name:
                helperType === "organization" ? organizationName : undefined,
              bio: bio.trim() || undefined,
            })
          : await registerUser({
              role: "beneficiary",
              full_name: fullName,
              email,
              password,
              phone,
              city,
              avatar,
              address,
              household_size: Number(householdSize),
              situation,
              national_id: nationalId.trim() || undefined,
            });
      const createdUser = res.user ?? {
        full_name: fullName,
        email,
        role: selectedRole,
        city,
        phone,
      };
      persistAuthUser(createdUser, false);
      toast.success("Account created", res.message);
      if (createdUser.role === "helper") {
        navigate(donationReturn ?? "/helper", { replace: true });
        return;
      } else if (createdUser.role === "beneficiary") {
        navigate("/beneficiary", { replace: true });
        return;
      } else {
        setSuccessMsg(res.message);
      }
      onFocusField();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      setApiError(msg);
      toast.error("Registration failed", msg);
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
        <h2 className="mt-4 text-2xl font-medium text-[#12102B]">
          Account created as {selectedRole === "helper" ? "Helper" : "Beneficiary"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5d5780]">{successMsg}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={selectedRole === "helper" ? "/helper" : "/"}
            className="rounded-full bg-[#FF6B4A] px-6 py-2.5 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105"
          >
            {selectedRole === "helper" ? "Open Helper Dashboard →" : "Return Home"}
          </Link>
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="cursor-pointer rounded-full border border-[#12102B]/18 px-6 py-2.5 text-xs font-medium text-[#12102B] transition hover:border-[#5B4BDB]"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div data-auth-stagger>
        <h1 className="text-[clamp(28px,3.6vw,40px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
          Become part of something bigger.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5d5780]">
          Join a community turning small acts of kindness into lasting impact.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <AccountTypeSelector
          selectedRole={selectedRole}
          onSelect={(role) => {
            onRoleChange(role);
            onFocusField();
          }}
        />

        {apiError && (
          <div className="rounded-xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-4 py-2.5 text-xs font-medium text-[#b93822]">
            {apiError}
          </div>
        )}

        {/* Common Registration Fields */}
        <div data-auth-stagger className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#5d5780]">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onFocus={onFocusField}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Karim El Amrani"
              className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs text-[#e04832]">{errors.full_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#5d5780]">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onFocus={onFocusField}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.org"
              className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            />
            {errors.email && <p className="mt-1 text-xs text-[#e04832]">{errors.email}</p>}
          </div>
        </div>

        <div data-auth-stagger className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-[#5d5780]">
              Phone number
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={phone}
              onFocus={onFocusField}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+212 6 00 00 00 00"
              className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            />
            {errors.phone && <p className="mt-1 text-xs text-[#e04832]">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="reg-city" className="block text-xs font-medium text-[#5d5780]">
              City
            </label>
            <select
              id="reg-city"
              value={city}
              onFocus={onFocusField}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            >
              <option value="Tangier">Tangier</option>
              <option value="Fès">Fès</option>
              <option value="Marrakech">Marrakech</option>
              <option value="Agadir">Agadir</option>
              <option value="Dakhla">Dakhla</option>
              <option value="Casablanca">Casablanca</option>
              <option value="Rabat">Rabat</option>
            </select>
          </div>
        </div>

        <div data-auth-stagger className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-[#5d5780]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-pass"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onFocus={onFocusField}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className="w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 pr-10 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#5d5780] hover:text-[#12102B]"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#e04832]">{errors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#5d5780]">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onFocus={onFocusField}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            />
            {errors.confirm_password && (
              <p className="mt-1 text-xs text-[#e04832]">{errors.confirm_password}</p>
            )}
          </div>
        </div>

        <div data-auth-stagger>
          <label className="block text-xs font-medium text-[#5d5780]">
            Profile picture <span className="text-[#8e89ab]">(optional)</span>
          </label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#12102B]/20 bg-[#f7f7fc] px-4 py-2.5 text-xs text-[#5d5780] transition hover:border-[#5B4BDB]">
            <span className="truncate">{avatar ? avatar.name : "Upload avatar image..."}</span>
            <Upload size={14} className="shrink-0 text-[#5B4BDB]" aria-hidden="true" />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>
        </div>

        {/* Role-Specific Fields */}
        <div ref={roleFieldsWrapRef}>
          {selectedRole === "helper" ? (
            <HelperFields
              helperType={helperType}
              organizationName={organizationName}
              bio={bio}
              onHelperTypeChange={setHelperType}
              onOrganizationNameChange={setOrganizationName}
              onBioChange={setBio}
              onFocusField={onFocusField}
              errors={errors}
            />
          ) : (
            <BeneficiaryFields
              address={address}
              householdSize={householdSize}
              situation={situation}
              nationalId={nationalId}
              onAddressChange={setAddress}
              onHouseholdSizeChange={setHouseholdSize}
              onSituationChange={setSituation}
              onNationalIdChange={setNationalId}
              onFocusField={onFocusField}
              errors={errors}
            />
          )}
        </div>

        <div data-auth-stagger className="pt-2">
          <button
            type="submit"
            disabled={loading || isTransitioning}
            aria-label={loading ? "Creating account" : undefined}
            onMouseEnter={onFocusField}
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#FF6B4A] px-6 py-3.5 text-sm font-semibold text-[#1a0a05] shadow-[0_12px_28px_-10px_rgba(255,107,74,0.6)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? <LoadingSpinner label="Creating account" size="sm" />
              : `Create ${selectedRole === "helper" ? "Helper" : "Beneficiary"} Account →`}
          </button>
        </div>
      </form>

      <p data-auth-stagger className="mt-5 text-center text-xs text-[#5d5780]">
        Already have an account?{" "}
        <button
          type="button"
          disabled={isTransitioning}
          onClick={onSwitchToLogin}
          className="cursor-pointer font-semibold text-[#5B4BDB] transition hover:underline disabled:opacity-50"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}
