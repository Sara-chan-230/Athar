import { useMemo, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import { useDistributor } from "../DistributorStore";

export default function DeliveryLocationsPage() {
  const { distributions } = useDistributor();
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return distributions.filter((item) =>
      !q || `${item.city} ${item.region} ${item.location} ${item.reference}`.toLowerCase().includes(q),
    );
  }, [distributions, query]);

  return (
    <div>
      <SectionHeader eyebrow="My Work · Field Route" title="Delivery Locations" description="Review addresses, recipients and scheduled routes assigned to you." />
      <div className="ath-filter-toolbar">
        <div className="ath-search" style={{ marginLeft: 0, maxWidth: 420 }}>
          <Search size={15} />
          <input className="ath-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search city, region or reference" />
        </div>
      </div>
      <div className="distributor-location-grid">
        {filtered.map((item) => (
          <article key={item.id} className="distributor-location-card">
            <span className="distributor-location-icon"><MapPin size={17} /></span>
            <div>
              <span className="ath-tag neutral">{item.reference}</span>
              <h2>{item.city}, {item.region}</h2>
              <p>{item.location}</p>
              <dl>
                <div><dt>Recipient</dt><dd>{item.recipient}</dd></div>
                <div><dt>Scheduled</dt><dd>{new Date(item.scheduledAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</dd></div>
              </dl>
              <StatusPill status={item.status} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
