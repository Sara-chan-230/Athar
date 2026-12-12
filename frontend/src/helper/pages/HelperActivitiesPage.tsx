import { useMemo, useState } from "react";
import { ArrowDownUp, CalendarDays, CircleDollarSign, History, HeartHandshake, Search } from "lucide-react";
import { EmptyState } from "../../admin/components/ui/primitives";
import { useHelper } from "../HelperStore";
import { formatDateTime, HelperPageHeader, PrototypeNotice } from "../components/HelperPageParts";

type ActivityFilter = "all" | "donation" | "volunteering";
type RangeFilter = "all" | "30" | "90";

export default function HelperActivitiesPage() {
  const { activities } = useHelper();
  const [type, setType] = useState<ActivityFilter>("all");
  const [range, setRange] = useState<RangeFilter>("all");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => activities.filter((activity) => {
    const matchesType = type === "all" || activity.type.toLowerCase() === type;
    const matchesSearch = `${activity.title} ${activity.detail}`.toLowerCase().includes(query.trim().toLowerCase());
    const date = new Date(activity.at);
    const withinRange = range === "all" || Number.isNaN(date.getTime()) || date.getTime() >= Date.now() - Number(range) * 86400000;
    return matchesType && matchesSearch && withinRange;
  }), [activities, type, range, query]);

  return <div className="helper-page">
    <HelperPageHeader eyebrow="MY CONTRIBUTIONS" title="My Activities" description="A single chronological history of the contributions linked to your account." />
    <PrototypeNotice />
    <section data-enter className="ath-card ath-card-flat helper-data-card">
      <div className="helper-activity-toolbar">
        <label className="helper-filter-search"><Search size={15} /><input className="ath-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activities" aria-label="Search activities" /></label>
        <label className="helper-filter-select"><span>Activity type</span><select className="ath-input" value={type} onChange={(event) => setType(event.target.value as ActivityFilter)}><option value="all">All activity</option><option value="donation">Donations</option><option value="volunteering">Volunteering</option></select></label>
        <label className="helper-filter-select"><span>Date range</span><select className="ath-input" value={range} onChange={(event) => setRange(event.target.value as RangeFilter)}><option value="all">Any time</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label>
      </div>
      {filtered.length ? <div className="helper-timeline">
        {filtered.map((activity) => {
          const isDonation = activity.type === "Donation";
          const Icon = isDonation ? CircleDollarSign : HeartHandshake;
          return <article className="helper-timeline-item" key={`${activity.type}-${activity.id}`}><span className={`helper-timeline-icon${isDonation ? " coral" : ""}`}><Icon size={15} /></span><div className="helper-timeline-copy"><div className="helper-timeline-meta"><span>{activity.type}</span><time dateTime={activity.at}>{formatDateTime(activity.at)}</time></div><h3>{activity.title}</h3><p>{activity.detail}</p></div></article>;
        })}
      </div> : <EmptyState icon={activities.length ? <ArrowDownUp size={21} /> : <History size={21} />} title={activities.length ? "No activities match these filters" : "No activities recorded yet"} description={activities.length ? "Adjust the activity type, date range, or search term." : "Donations and volunteering participation will appear here when recorded on your account."} action={activities.length ? <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => { setType("all"); setRange("all"); setQuery(""); }}>Clear filters</button> : <CalendarDays size={16} />} />}
    </section>
  </div>;
}
