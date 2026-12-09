import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail, MapPin, Send } from "lucide-react";
import PageShell from "../components/ui/PageShell";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General inquiry");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <PageShell
      eyebrow="04 / Contact"
      title="Reach our coordination team."
      subtitle="Questions about campaigns, partnerships, volunteering, or beneficiary support? Send us a message."
    >
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc] p-6">
            <div className="flex items-center gap-3 text-sm font-semibold text-[#16103a]">
              <Mail size={16} className="text-[#6b4df0]" aria-hidden="true" />
              <span>Direct Email</span>
            </div>
            <p className="mt-2 text-sm text-[#5d5780]">contact@athar.org</p>
          </div>

          <div className="rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc] p-6">
            <div className="flex items-center gap-3 text-sm font-semibold text-[#16103a]">
              <MapPin size={16} className="text-[#ff6b4a]" aria-hidden="true" />
              <span>Regional Hubs</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#5d5780]">
              Tangier · Fès · Marrakech · Agadir · Dakhla
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc] p-10 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#efe9ff] text-[#6b4df0]">
                <CheckCircle2 size={24} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-2xl font-medium text-[#16103a]">
                Message received
              </h2>
              <p className="mt-2 text-sm text-[#5d5780]">
                Thank you, {name || "friend"}. A steward from our team will reply to{" "}
                <strong>{email}</strong> within 1–2 business days.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMessage("");
                }}
                className="mt-6 cursor-pointer rounded-full border border-[#16103a]/20 px-5 py-2.5 text-xs font-semibold text-[#16103a]"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-3xl border border-[#16103a]/10 bg-white p-6 sm:p-8"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-[#5d5780]">
                    Full name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Youssef Amrani"
                    className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium text-[#5d5780]">
                    Email address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.org"
                    className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-topic" className="block text-xs font-medium text-[#5d5780]">
                  Topic
                </label>
                <select
                  id="c-topic"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                >
                  <option>General inquiry</option>
                  <option>Volunteer dispatch</option>
                  <option>Community campaign request</option>
                  <option>Donor receipt support</option>
                </select>
              </div>

              <div>
                <label htmlFor="c-msg" className="block text-xs font-medium text-[#5d5780]">
                  Message
                </label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share how we can assist or collaborate..."
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#6b4df0]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#16103a] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#6b4df0]"
              >
                <Send size={15} aria-hidden="true" />
                <span>Send Message</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </PageShell>
  );
}
