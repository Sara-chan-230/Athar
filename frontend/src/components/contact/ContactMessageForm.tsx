import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import { apiRequest } from "../../services/apiClient";
import { useToast } from "../../context/ToastContext";

export default function ContactMessageForm() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General inquiry");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setError(null);
    setSending(true);
    try {
      await apiRequest("/api/contact", {
        method: "POST",
        body: { name, email, subject, message },
      });
      setSent(true);
      toast.success("Message delivered", "Our coordination desk received your note and will reply soon.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send message right now.";
      setError(msg);
      toast.error("Could not send message", msg);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div
        role="status"
        className="flex h-full min-h-[480px] flex-col items-center justify-center rounded-[28px] border border-[#12102B]/10 bg-[#f7f7fc] p-8 text-center sm:p-12 lg:col-span-7"
      >
        <span className="grid size-14 place-items-center rounded-full bg-[#FF6B4A]/15 text-[#5B4BDB]">
          <CheckCircle2 size={26} aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-2xl font-medium tracking-[-0.02em] text-[#12102B]">
          Message received.
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5d5780] sm:text-base">
          Thank you, {name || "friend"}. A steward from our team will reply to{" "}
          <strong className="font-semibold text-[#12102B]">{email}</strong> within 1–2 business
          days.
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setMessage("");
          }}
          className="mt-7 cursor-pointer rounded-full border border-[#12102B]/15 px-5 py-2.5 text-xs font-semibold text-[#12102B] transition hover:border-[#5B4BDB] hover:text-[#5B4BDB]"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-[28px] border border-[#12102B]/10 bg-[#f7f7fc] p-6 sm:p-8 lg:col-span-7"
    >
      <div className="border-b border-[#12102B]/10 pb-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#5B4BDB] uppercase">
          Send a message
        </p>
        <h2 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-[#12102B]">
          How can we help?
        </h2>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="c-name"
            className="block text-[11px] font-semibold tracking-wide text-[#5d5780] uppercase"
          >
            Full name
          </label>
          <input
            id="c-name"
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Youssef Amrani"
            className="mt-2 w-full rounded-xl border border-[#12102B]/12 bg-white px-4 py-3.5 text-sm text-[#12102B] outline-none transition placeholder:text-[#8e89a5] focus:border-[#5B4BDB] focus:ring-4 focus:ring-[#5B4BDB]/10"
          />
        </div>
        <div>
          <label
            htmlFor="c-email"
            className="block text-[11px] font-semibold tracking-wide text-[#5d5780] uppercase"
          >
            Email address
          </label>
          <input
            id="c-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.org"
            className="mt-2 w-full rounded-xl border border-[#12102B]/12 bg-white px-4 py-3.5 text-sm text-[#12102B] outline-none transition placeholder:text-[#8e89a5] focus:border-[#5B4BDB] focus:ring-4 focus:ring-[#5B4BDB]/10"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="c-topic"
          className="block text-[11px] font-semibold tracking-wide text-[#5d5780] uppercase"
        >
          Topic
        </label>
        <select
          id="c-topic"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          className="mt-2 w-full rounded-xl border border-[#12102B]/12 bg-white px-4 py-3.5 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:ring-4 focus:ring-[#5B4BDB]/10"
        >
          <option>General inquiry</option>
          <option>Volunteer dispatch</option>
          <option>Community campaign request</option>
          <option>Donor receipt support</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="c-msg"
          className="block text-[11px] font-semibold tracking-wide text-[#5d5780] uppercase"
        >
          Message
        </label>
        <textarea
          id="c-msg"
          rows={5}
          required
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Share how we can assist or collaborate..."
          className="mt-2 w-full resize-y rounded-xl border border-[#12102B]/12 bg-white px-4 py-3.5 text-sm leading-relaxed text-[#12102B] outline-none transition placeholder:text-[#8e89a5] focus:border-[#5B4BDB] focus:ring-4 focus:ring-[#5B4BDB]/10"
        />
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-4 py-2.5 text-xs font-medium text-[#b93822]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={sending}
        aria-label={sending ? "Sending message" : undefined}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF6B4A] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105 disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#5B4BDB]"
      >
        {sending ? <LoadingSpinner label="Sending message" size="sm" /> : <><Send size={15} aria-hidden="true" /><span>Send message</span></>}
      </button>
    </form>
  );
}
