interface BeneficiaryFieldsProps {
  address: string;
  householdSize: string;
  situation: string;
  nationalId: string;
  onAddressChange: (val: string) => void;
  onHouseholdSizeChange: (val: string) => void;
  onSituationChange: (val: string) => void;
  onNationalIdChange: (val: string) => void;
  onFocusField: () => void;
  errors: Record<string, string>;
}

export default function BeneficiaryFields({
  address,
  householdSize,
  situation,
  nationalId,
  onAddressChange,
  onHouseholdSizeChange,
  onSituationChange,
  onNationalIdChange,
  onFocusField,
  errors,
}: BeneficiaryFieldsProps) {
  return (
    <div className="space-y-4 border-t border-[#12102B]/10 pt-4">
      <div data-role-field className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="reg-address"
            className="block text-xs font-medium text-[#5d5780]"
          >
            Address
          </label>
          <input
            id="reg-address"
            type="text"
            required
            value={address}
            onFocus={onFocusField}
            onChange={(e) => onAddressChange(e.target.value)}
            placeholder="Quartier Al Massira, Rue 12"
            className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
          />
          {errors.address && (
            <p className="mt-1 text-xs text-[#e04832]">{errors.address}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="reg-household"
            className="block text-xs font-medium text-[#5d5780]"
          >
            Household size
          </label>
          <input
            id="reg-household"
            type="number"
            min={1}
            max={30}
            required
            value={householdSize}
            onFocus={onFocusField}
            onChange={(e) => onHouseholdSizeChange(e.target.value)}
            placeholder="4"
            className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
          />
          {errors.household_size && (
            <p className="mt-1 text-xs text-[#e04832]">{errors.household_size}</p>
          )}
        </div>
      </div>

      <div data-role-field>
        <label
          htmlFor="reg-situation"
          className="block text-xs font-medium text-[#5d5780]"
        >
          Personal situation
        </label>
        <textarea
          id="reg-situation"
          rows={2}
          required
          value={situation}
          onFocus={onFocusField}
          onChange={(e) => onSituationChange(e.target.value)}
          placeholder="Briefly describe the support needed for your household..."
          className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
        />
        {errors.situation && (
          <p className="mt-1 text-xs text-[#e04832]">{errors.situation}</p>
        )}
      </div>

      <div data-role-field>
        <label htmlFor="reg-nid" className="block text-xs font-medium text-[#5d5780]">
          National ID <span className="text-[#8e89ab]">(optional · encrypted)</span>
        </label>
        <input
          id="reg-nid"
          type="text"
          value={nationalId}
          onFocus={onFocusField}
          onChange={(e) => onNationalIdChange(e.target.value)}
          placeholder="AB123456"
          className="mt-1.5 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
        />
      </div>
    </div>
  );
}
