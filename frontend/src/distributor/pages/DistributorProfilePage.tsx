import { useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { SectionHeader } from "../../admin/components/ui/primitives";
import { useDistributor } from "../DistributorStore";

export default function DistributorProfilePage() {
  const { profile, updateProfile, toast } = useDistributor();
  const [form, setForm] = useState(profile);

  return (
    <div>
      <SectionHeader eyebrow="Account · Field Distributor" title="My Profile" description="View your distributor information and update permitted contact details." />
      <div className="ath-grid-12">
        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-8">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              updateProfile(form);
              toast("success", "Profile updated", "Your permitted contact details were saved locally.");
            }}
            style={{ display: "grid", gap: 14 }}
          >
            <div className="ath-form-grid">
              <div className="ath-field"><label className="ath-label">Full Name</label><input className="ath-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
              <div className="ath-field"><label className="ath-label">Employee ID</label><input className="ath-input" value={form.employeeId} disabled /></div>
            </div>
            <div className="ath-form-grid">
              <div className="ath-field"><label className="ath-label">Email</label><input className="ath-input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div>
              <div className="ath-field"><label className="ath-label">Phone</label><input className="ath-input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div>
            </div>
            <div className="ath-form-grid">
              <div className="ath-field"><label className="ath-label">City</label><input className="ath-input" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></div>
              <div className="ath-field"><label className="ath-label">Assigned Vehicle</label><input className="ath-input" value={form.vehicle} disabled /></div>
            </div>
            <div className="ath-field"><label className="ath-label">Address</label><input className="ath-input" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></div>
            <button type="submit" className="ath-btn ath-btn-primary" style={{ justifySelf: "end" }}><Save size={15} /> Save changes</button>
          </form>
        </section>
        <aside data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-4">
          <span className="distributor-profile-avatar">{form.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span>
          <h2 style={{ fontSize: 18, margin: "12px 0 4px" }}>{form.name}</h2>
          <p style={{ margin: 0, color: "var(--ath-mute)", fontSize: 12.5 }}>Field Distributor · {form.city}</p>
          <div className="ath-protect neutral" style={{ marginTop: 16, width: "100%" }}>
            <ShieldCheck size={14} /><span>Role and permissions cannot be changed.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
