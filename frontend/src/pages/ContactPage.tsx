import ContactInfoPanel from "../components/contact/ContactInfoPanel";
import ContactMessageForm from "../components/contact/ContactMessageForm";
import PageShell from "../components/ui/PageShell";

export default function ContactPage() {
  return (
    <PageShell
      eyebrow="05 / Contact"
      title="Let’s make room for a conversation."
      subtitle="Questions about a campaign, volunteering, or community support? Our team is ready to listen."
    >
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <ContactInfoPanel />
        <ContactMessageForm />
      </div>
    </PageShell>
  );
}
