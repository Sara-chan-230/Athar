import { HandHeart, HeartHandshake } from "lucide-react";
import type { UserRole } from "../../services/authService";

interface AccountTypeSelectorProps {
  selectedRole: UserRole;
  onSelect: (role: UserRole) => void;
}

export default function AccountTypeSelector({
  selectedRole,
  onSelect,
}: AccountTypeSelectorProps) {
  return (
    <div data-auth-stagger className="grid gap-3 sm:grid-cols-2">
      <button
        type="button"
        onClick={() => onSelect("helper")}
        className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-300 ${
          selectedRole === "helper"
            ? "border-[#5B4BDB] bg-[#5B4BDB]/[0.06] shadow-[0_8px_24px_-8px_rgba(91,75,219,0.28)]"
            : "border-[#12102B]/12 bg-white hover:border-[#5B4BDB]/45"
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`grid size-9 place-items-center rounded-xl transition ${
              selectedRole === "helper"
                ? "bg-[#5B4BDB] text-white"
                : "bg-[#f4f3fb] text-[#5B4BDB]"
            }`}
          >
            <HandHeart size={18} aria-hidden="true" />
          </span>
          <span
            className={`h-2.5 w-2.5 rounded-full transition ${
              selectedRole === "helper" ? "bg-[#FF6B4A]" : "bg-[#12102B]/15"
            }`}
          />
        </div>
        <div className="mt-3">
          <p className="text-sm font-semibold text-[#12102B]">I want to help.</p>
          <p className="mt-1 text-xs leading-relaxed text-[#5d5780]">
            Contribute to meaningful causes through donations and volunteering.
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onSelect("beneficiary")}
        className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-300 ${
          selectedRole === "beneficiary"
            ? "border-[#FF6B4A] bg-[#FF6B4A]/[0.06] shadow-[0_8px_24px_-8px_rgba(255,107,74,0.28)]"
            : "border-[#12102B]/12 bg-white hover:border-[#FF6B4A]/45"
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`grid size-9 place-items-center rounded-xl transition ${
              selectedRole === "beneficiary"
                ? "bg-[#FF6B4A] text-white"
                : "bg-[#fff2ee] text-[#FF6B4A]"
            }`}
          >
            <HeartHandshake size={18} aria-hidden="true" />
          </span>
          <span
            className={`h-2.5 w-2.5 rounded-full transition ${
              selectedRole === "beneficiary" ? "bg-[#5B4BDB]" : "bg-[#12102B]/15"
            }`}
          />
        </div>
        <div className="mt-3">
          <p className="text-sm font-semibold text-[#12102B]">I need support.</p>
          <p className="mt-1 text-xs leading-relaxed text-[#5d5780]">
            Connect with a community ready to support people and families in need.
          </p>
        </div>
      </button>
    </div>
  );
}
