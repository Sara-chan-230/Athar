import { Building2, User } from "lucide-react";
import type { HelperType } from "../../services/authService";

interface HelperFieldsProps {
  helperType: HelperType;
  organizationName: string;
  bio: string;
  onHelperTypeChange: (type: HelperType) => void;
  onOrganizationNameChange: (val: string) => void;
  onBioChange: (val: string) => void;
  onFocusField: () => void;
  errors: Record<string, string>;
}

export default function HelperFields({
  helperType,
  organizationName,
  bio,
  onHelperTypeChange,
  onOrganizationNameChange,
  onBioChange,
  onFocusField,
  errors,
}: HelperFieldsProps) {
  return (
    <div className="space-y-4 border-t border-[#12102B]/10 pt-4">
      <div data-role-field>
        <label className="block text-xs font-medium text-[#5d5780]">
          Helper type
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onHelperTypeChange("individual")}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
              helperType === "individual"
                ? "border-[#5B4BDB] bg-[#5B4BDB]/10 text-[#5B4BDB]"
                : "border-[#12102B]/12 bg-[#f7f7fc] text-[#5d5780] hover:border-[#5B4BDB]/40"
            }`}
          >
            <User size={14} aria-hidden="true" />
            <span>Individual</span>
          </button>
          <button
            type="button"
            onClick={() => onHelperTypeChange("organization")}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
              helperType === "organization"
                ? "border-[#5B4BDB] bg-[#5B4BDB]/10 text-[#5B4BDB]"
                : "border-[#12102B]/12 bg-[#f7f7fc] text-[#5d5780] hover:border-[#5B4BDB]/40"
            }`}
          >
            <Building2 size={14} aria-hidden="true" />
            <span>Organization</span>
          </button>
        </div>
      </div>

      {helperType === "organization" && (
        <div data-role-field>
          <label
            htmlFor="reg-org-name"
            className="block text-xs font-medium text-[#5d5780]"
          >
            Organization name
          </label>
          <input
            id="reg-org-name"
            type="text"
            required
            value={organizationName}
            onFocus={onFocusField}
            onChange={(e) => onOrganizationNameChange(e.target.value)}
            placeholder="Association Atlas Solidaire"
            className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
          />
          {errors.organization_name && (
            <p className="mt-1 text-xs text-[#e04832]">{errors.organization_name}</p>
          )}
        </div>
      )}

      <div data-role-field>
        <label htmlFor="reg-bio" className="block text-xs font-medium text-[#5d5780]">
          Short biography <span className="text-[#8e89ab]">(optional)</span>
        </label>
        <textarea
          id="reg-bio"
          rows={2}
          value={bio}
          onFocus={onFocusField}
          onChange={(e) => onBioChange(e.target.value)}
          placeholder="Tell the community what inspires you to help..."
          className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
        />
      </div>
    </div>
  );
}
