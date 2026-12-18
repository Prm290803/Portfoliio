import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import { OPEN_STATUSES, STATUSES } from "./inquiryStatus";
import { StatusBadge, isOverdue } from "./Inquiries";
import { Card, ErrorBox, PageHeader, Spinner, formatDate } from "./ui";

const rupees = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Stat({ label, value, sub, to }) {
  const body = (
    <Card className="p-5 h-full hover:border-neutral-400 transition-colors">
      <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-2 text-3xl font-semibold tabular-nums text-neutral-900">{value}</div>
      {sub && <div className="mt-1 text-xs text-neutral-500">{sub}</div>}
    </Card>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      supabase.from("bc_inquiries").select("id, created_at, name, company, service, status, follow_up_on, estimated_value").order("created_at", { ascending: false }).limit(1000),
      supabase.from("bc_projects").select("id", { count: "exact", head: true }),
      supabase.from("bc_services").select("id", { count: "exact", head: true }),
      supabase.from("bc_team").select("id", { count: "exact", head: true }),
    ]).then(([inq, p, s, t]) => {
      const err = inq.error || p.error || s.error || t.error;
      if (err) setError(err);
      else setData({ inquiries: inq.data, projects: p.count, services: s.count, team: t.count });
    });
  }, []);

  if (!data) return error ? <ErrorBox error={error} /> : <Spinner />;

  const rows = data.inquiries.filter((r) => r.status !== "spam");
  const weekAgo = Date.now() - 7 * 864e5;
  const newThisWeek = rows.filter((r) => new Date(r.created_at).getTime() > weekAgo).length;
  const open = rows.filter((r) => OPEN_STATUSES.includes(r.status));
  const due = rows.filter(isOverdue);
  const won = rows.filter((r) => r.status === "won");
  const closed = won.length + rows.filter((r) => r.status === "lost").length;
  const sum = (list) => list.reduce((a, r) => a + Number(r.estimated_value || 0), 0);

  return (
    <div>
      <PageHeader title="Overview" subtitle="How your inquiries are moving, at a glance." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="New this week" value={newThisWeek} to="/admin/inquiries?tab=new" />
        <Stat label="Open leads" value={open.length} sub={sum(open) ? `${rupees(sum(open))} in pipeline` : undefined} to="/admin/inquiries" />
        <Stat label="Follow-ups due" value={due.length} sub={due.length ? "Waiting on you" : "All caught up"} to="/admin/inquiries?tab=followup" />
        <Stat label="Won" value={won.length} sub={closed ? `${Math.round((won.length / closed) * 100)}% of closed · ${rupees(sum(won))}` : undefined} to="/admin/inquiries?tab=won" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-neutral-900">Latest inquiries</h2>
            <Link to="/admin/inquiries?tab=all" className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {rows.length === 0 ? (
            <p className="px-5 py-8 text-sm text-neutral-500">No inquiries yet. They'll appear here as soon as someone uses the contact form.</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {rows.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <Link to={`/admin/inquiries/${r.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-neutral-50">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-neutral-900">{r.name}</div>
                      <div className="truncate text-xs text-neutral-500">{[r.company, r.service].filter(Boolean).join(" · ") || "—"}</div>
                    </div>
                    <span className="hidden text-xs text-neutral-400 sm:block">{formatDate(r.created_at)}</span>
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold text-neutral-900">Pipeline</h2>
            <ul className="space-y-2.5">
              {STATUSES.filter((s) => s.value !== "spam").map((s) => {
                const n = rows.filter((r) => r.status === s.value).length;
                const pct = rows.length ? (n / rows.length) * 100 : 0;
                return (
                  <li key={s.value}>
                    <Link to={`/admin/inquiries?tab=${s.value}`} className="block">
                      <div className="flex justify-between text-xs text-neutral-600">
                        <span>{s.label}</span>
                        <span className="tabular-nums">{n}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-neutral-100">
                        <div className="h-1.5 rounded-full bg-neutral-900" style={{ width: `${pct}%` }} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-neutral-900">Website content</h2>
            <ul className="space-y-2 text-sm">
              {[["projects", "Projects"], ["services", "Services"], ["team", "Team members"]].map(([k, label]) => (
                <li key={k}>
                  <Link to={`/admin/${k}`} className="flex justify-between text-neutral-600 hover:text-neutral-900">
                    <span>{label}</span>
                    <span className="tabular-nums">{data[k]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
