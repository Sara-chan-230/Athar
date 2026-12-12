import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FileCheck2, Lock, Search, ShieldCheck } from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import type { AidStatus } from "../types";
import { EmptyState, SectionHeader, StatusPill, money, shortTime } from "../components/ui/primitives";
import { useSectionReveal } from "../hooks/motion";

const AID_STATUS_TABS: Array<{ key: "all" | AidStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "in_review", label: "Under Review" },
  { key: "need_info", label: "Info Needed" },
  { key: "approved", label: "Approved" },
  { key: "fulfilled", label: "Fulfilled" },
  { key: "rejected", label: "Rejected" },
];

export default function AidRequestsAdminPage() {
  const { state } = useAdmin();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [statusFilter, setStatusFilter] = useState<"all" | AidStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.aidRequests.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (categoryFilter !== "all" && a.category !== categoryFilter) return false;
      if (
        q &&
        !a.beneficiary.toLowerCase().includes(q) &&
        !a.reference.toLowerCase().includes(q) &&
        !a.city.toLowerCase().includes(q) &&
        !a.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.aidRequests, statusFilter, categoryFilter, query]);

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Operations · Beneficiary Requests"
        title="Aid Requests Queue"
        description="Every request must be opened for full contextual and document inspection before any approval or rejection can be recorded."
      />

      <div data-enter className="ath-protect neutral" style={{ marginBottom: 20, width: "100%" }}>
        <Lock size={15} aria-hidden="true" />
        <span>
          <strong>Dignity & Verification Standard:</strong> Decisions are disabled inside summary rows.
          Open the dedicated Review Page for each beneficiary to inspect their full story, household details, and supporting evidence first.
        </span>
      </div>

      <div
        data-enter
        className="ath-filter-toolbar"
      >
        <div className="ath-tabs" role="tablist" aria-label="Aid status filter">
          {AID_STATUS_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.key}
              className={`ath-tab${statusFilter === t.key ? " is-active" : ""}`}
              onClick={() => setStatusFilter(t.key)}
            >
              {t.label}
              <span className="ath-tab-count">
                {t.key === "all"
                  ? state.aidRequests.length
                  : state.aidRequests.filter((a) => a.status === t.key).length}
              </span>
            </button>
          ))}
        </div>

        <select
          className="ath-select"
          style={{ width: 165 }}
          value={categoryFilter}
          aria-label="Filter by category"
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All categories</option>
          <option value="Medical">Medical</option>
          <option value="Food">Food</option>
          <option value="Education">Education</option>
          <option value="Housing">Housing</option>
          <option value="Livelihood">Livelihood</option>
        </select>

        <div className="ath-search" style={{ marginLeft: "auto" }}>
          <Search size={15} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, beneficiary, city…"
          />
        </div>
      </div>

      <div data-enter className="ath-card ath-card-flat">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck size={22} />}
            title="No aid requests match this view"
            description="Try clearing category or keyword filters."
          />
        ) : (
          <div className="ath-table-wrap">
            <table className="ath-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Beneficiary</th>
                  <th>Category</th>
                  <th>Urgency</th>
                  <th>Docs</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Review</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((req) => {
                  const verifiedDocs = req.documents.filter((d) => d.verified).length;
                  return (
                    <tr key={req.id}>
                      <td style={{ fontFamily: "monospace", fontSize: 12.5, fontWeight: 600 }}>
                        {req.reference}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{req.beneficiary}</div>
                        <div style={{ fontSize: 12, color: "var(--ath-mute)" }}>
                          {req.city} · Household of {req.household} · {money(req.amount)}
                        </div>
                      </td>
                      <td>
                        <span className="ath-tag">{req.category}</span>
                      </td>
                      <td>
                        <span
                          className={`ath-tag ${req.urgency === "critical" ? "coral" : "neutral"}`}
                          style={{ textTransform: "uppercase" }}
                        >
                          {req.urgency}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 5 }}>
                          <FileCheck2 size={14} color="#5B4BDB" />
                          {verifiedDocs}/{req.documents.length}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: "var(--ath-mute)" }}>
                        {shortTime(req.submittedAt)}
                      </td>
                      <td>
                        <StatusPill status={req.status} />
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="ath-btn ath-btn-primary ath-btn-sm"
                          onClick={() => navigate(`/admin/aid-requests/${req.id}`)}
                        >
                          Open Full Review
                          <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
