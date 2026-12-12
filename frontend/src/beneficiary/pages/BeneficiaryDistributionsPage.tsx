import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, HandHeart, MapPin, Search, ShieldCheck } from "lucide-react";
import Drawer from "../../admin/components/ui/Drawer";
import { EmptyState, ProgressBar, StatusPill } from "../../admin/components/ui/primitives";
import type { Distribution } from "../../admin/types";
import {
  BeneficiaryNotice, BeneficiaryPageHeader, formatBeneficiaryDate, formatBeneficiaryDateTime,
} from "../components/BeneficiaryPageParts";
import { useBeneficiary } from "../BeneficiaryStore";

const DISTRIBUTION_LABELS: Record<Distribution["status"], string> = {
  pending: "Awaiting preparation",
  preparing: "Being prepared",
  assigned: "Delivery scheduled",
  in_transit: "In transit",
  in_progress: "In progress",
  delivered: "Delivered",
  verified: "Handover confirmed",
  issue: "Needs attention",
  cancelled: "Cancelled",
};

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "In progress" },
  { value: "verified", label: "Completed" },
  { value: "issue", label: "Needs attention" },
] as const;

function DistributionDetails({ distribution, onClose }: { distribution: Distribution; onClose: () => void }) {
  return <Drawer open onClose={onClose} labelledBy="beneficiary-distribution-title" className="athar-admin beneficiary-admin">
    <div className="beneficiary-drawer-heading"><p className="ath-eyebrow">ASSISTANCE HANDOVER</p><h2 id="beneficiary-distribution-title">{distribution.title}</h2><div className="beneficiary-drawer-meta"><code>{distribution.reference}</code><StatusPill status={distribution.status} label={DISTRIBUTION_LABELS[distribution.status]} /></div></div>
    <div className="beneficiary-distribution-progress-card"><div><span>Delivery progress</span><strong>{distribution.progressPct}%</strong></div><ProgressBar value={distribution.progressPct} height={8} /><small>{distribution.progressPct === 100 ? "The handover has been confirmed." : "We will update this status as your assistance is coordinated."}</small></div>
    <section className="beneficiary-detail-section"><h3>Distribution details</h3><dl className="beneficiary-detail-grid"><div><dt>Linked request</dt><dd>{distribution.linkedRequestRef}</dd></div><div><dt>Planned date</dt><dd>{formatBeneficiaryDate(distribution.plannedFor)}</dd></div><div><dt>Location</dt><dd>{distribution.location}</dd></div><div><dt>Region</dt><dd>{distribution.region}</dd></div><div><dt>Items</dt><dd>{distribution.items}</dd></div><div><dt>Quantity</dt><dd>{distribution.quantity} items</dd></div><div><dt>Household</dt><dd>{distribution.beneficiaries} people</dd></div><div><dt>Coordinator</dt><dd>{distribution.coordinator}</dd></div></dl>{distribution.note && <div className="beneficiary-detail-alert"><MapPin size={14} /><span><strong>Coordination note</strong><small>{distribution.note}</small></span></div>}{distribution.deliveryConfirmation && <div className="beneficiary-delivery-confirmation"><CheckCircle2 size={15} /><span><strong>Handover confirmed</strong><small>{distribution.deliveryConfirmation}</small></span></div>}</section>
    <section className="beneficiary-detail-section"><h3>Progress history</h3><div className="beneficiary-timeline">{distribution.timeline.map((entry) => <article key={entry.id}><span className="beneficiary-timeline-dot" /><div><time>{formatBeneficiaryDateTime(entry.at)}</time><strong>{entry.label}</strong><p>Updated by {entry.by}</p></div></article>)}</div></section>
    <p className="beneficiary-detail-privacy"><ShieldCheck size={13} /> Distribution information is visible only to you and authorized Athar staff.</p>
    <div className="ath-drawer-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={onClose}>Close</button>{distribution.linkedRequestRef && <Link className="ath-btn ath-btn-quiet" to={`/beneficiary/requests?request=${encodeURIComponent(distribution.linkedRequestRef)}`}>Related request <ArrowRight size={13} /></Link>}</div>
  </Drawer>;
}

export default function BeneficiaryDistributionsPage() {
  const { distributions } = useBeneficiary();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]["value"]>("all");
  const [query, setQuery] = useState("");
  const selected = distributions.find((item) => item.id === searchParams.get("distribution")) ?? null;
  const closeDetails = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("distribution");
    setSearchParams(next, { replace: true });
  };
  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return distributions.filter((item) => {
      const active = !["verified", "cancelled"].includes(item.status);
      if (filter === "active" && !active) return false;
      if (filter === "verified" && item.status !== "verified") return false;
      if (filter === "issue" && item.status !== "issue") return false;
      return !normalized || `${item.reference} ${item.title} ${item.items} ${item.location}`.toLowerCase().includes(normalized);
    }).sort((a, b) => new Date(b.plannedFor).getTime() - new Date(a.plannedFor).getTime());
  }, [distributions, filter, query]);
  const activeCount = distributions.filter((item) => !["verified", "cancelled"].includes(item.status)).length;
  const completedCount = distributions.filter((item) => item.status === "verified").length;

  return <div className="beneficiary-page">
    <BeneficiaryPageHeader eyebrow="MY ASSISTANCE" title="My Distributions" description="See the assistance linked to your approved requests and follow its preparation or delivery." />
    <BeneficiaryNotice>Aid request approval and distribution coordination are separate steps. A distribution appears here only when assistance has been arranged for your account.</BeneficiaryNotice>
    <div className="beneficiary-small-stats"><div><HandHeart size={16} /><span><strong>{activeCount}</strong><small>In progress</small></span></div><div><CheckCircle2 size={16} /><span><strong>{completedCount}</strong><small>Completed handovers</small></span></div></div>
    <div className="ath-filter-toolbar beneficiary-filter-toolbar"><div className="ath-tabs" role="tablist" aria-label="Filter distributions">{STATUS_FILTERS.map((item) => <button type="button" role="tab" aria-selected={filter === item.value} className={`ath-tab${filter === item.value ? " is-active" : ""}`} key={item.value} onClick={() => setFilter(item.value)}>{item.label}<span className="ath-tab-count">{item.value === "all" ? distributions.length : item.value === "active" ? activeCount : item.value === "verified" ? completedCount : distributions.filter((distribution) => distribution.status === "issue").length}</span></button>)}</div></div>
    <section className="ath-card ath-card-flat beneficiary-request-list-card">
      <div className="beneficiary-table-toolbar"><div className="ath-search"><Search size={14} /><input className="ath-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference, item, or location" aria-label="Search distributions" /></div></div>
      {rows.length ? <div className="beneficiary-distribution-cards">{rows.map((distribution) => <button type="button" className="beneficiary-distribution-card" key={distribution.id} onClick={() => { const next = new URLSearchParams(searchParams); next.set("distribution", distribution.id); setSearchParams(next); }}><span className="beneficiary-distribution-icon"><HandHeart size={17} /></span><span className="beneficiary-distribution-main"><span className="beneficiary-distribution-card-head"><strong>{distribution.title}</strong><StatusPill status={distribution.status} label={DISTRIBUTION_LABELS[distribution.status]} /></span><small>{distribution.reference} · Request {distribution.linkedRequestRef}</small><span className="beneficiary-distribution-card-detail"><span><MapPin size={12} />{distribution.location}</span><span>{distribution.items}</span></span><ProgressBar value={distribution.progressPct} height={5} /></span><span className="beneficiary-distribution-side"><small>{distribution.status === "verified" ? "Completed" : "Planned"}</small><strong>{formatBeneficiaryDate(distribution.plannedFor)}</strong><ArrowRight size={14} /></span></button>)}</div> : <EmptyState icon={<HandHeart size={22} />} title={distributions.length ? "No distributions match your filters" : "No distributions yet"} description={distributions.length ? "Try another search or filter." : "When assistance is approved and scheduled for your account, distribution details will appear here."} />}
    </section>
    {selected && <DistributionDetails distribution={selected} onClose={closeDetails} />}
  </div>;
}
