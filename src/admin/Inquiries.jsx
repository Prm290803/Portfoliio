/* eslint-disable react-refresh/only-export-components */
// Contact-form inquiries: a pipeline list and a detail page with status,
// follow-up date, value and a notes timeline.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Download, Mail, MessageCircle, Phone, Search, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { OPEN_STATUSES, PRIORITIES, STATUSES, statusInfo } from "./inquiryStatus";
import { Button, Card, Empty, ErrorBox, Field, Input, PageHeader, Select, Spinner, Textarea, cx, formatDate } from "./ui";
import { useAdmin } from "./auth";

export function StatusBadge({ status }) {
  const s = statusInfo(status);
  return <span className={cx("inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", s.color)}>{s.label}</span>;
}

const today = () => new Date().toISOString().slice(0, 10);
export const isOverdue = (row) => row.follow_up_on && row.follow_up_on <= today() && OPEN_STATUSES.includes(row.status);

const TABS = [
  { value: "open", label: "Open", match: (r) => OPEN_STATUSES.includes(r.status) },
  { value: "followup", label: "Follow-up due", match: isOverdue },
  ...STATUSES.map((s) => ({ value: s.value, label: s.label, match: (r) => r.status === s.value })),
  { value: "all", label: "All", match: (r) => r.status !== "spam" },
];

function toCsv(rows) {
  const cols = ["id", "created_at", "name", "email", "phone", "company", "service", "budget", "status", "priority", "follow_up_on", "estimated_value", "message", "source"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function InquiryList() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "open";
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase
      .from("bc_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data, error }) => (error ? setError(error) : setRows(data)));
  }, []);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.value, rows ? rows.filter(t.match).length : 0])), [rows]);

  const visible = useMemo(() => {
    if (!rows) return [];
    const t = TABS.find((x) => x.value === tab) || TABS[0];
    const needle = q.trim().toLowerCase();
    return rows
      .filter(t.match)
      .filter((r) => !needle || [r.name, r.email, r.company, r.phone, r.message, r.service].some((v) => v?.toLowerCase().includes(needle)));
  }, [rows, tab, q]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(visible)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `inquiries-${tab}-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <PageHeader
        title="Inquiries"
        subtitle="Every message from the website's contact form. Track each one until it's won or lost."
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={!visible.length}>
            <Download className="w-4 h-4" /> Export CSV
          </Button>
        }
      />
      <ErrorBox error={error} />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setParams(t.value === "open" ? {} : { tab: t.value })}
            className={cx(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              tab === t.value ? "bg-neutral-900 text-white" : "bg-white border border-neutral-200 text-neutral-600 hover:border-neutral-400"
            )}
          >
            {t.label}
            <span className={cx("ml-1.5", tab === t.value ? "text-neutral-300" : "text-neutral-400")}>{counts[t.value]}</span>
          </button>
        ))}
      </div>
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, company, message…" className="pl-9" />
      </div>
      {!rows ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <Card>
          <Empty>No inquiries here.</Empty>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">Interested in</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Follow up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3 whitespace-nowrap text-neutral-500">
                    <Link to={`/admin/inquiries/${r.id}`} className="block">{formatDate(r.created_at)}</Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/inquiries/${r.id}`} className="block">
                      <span className="font-medium text-neutral-900">{r.name}</span>
                      {r.priority === "high" && <span className="ml-2 text-xs font-medium text-red-600">High</span>}
                      <span className="block text-xs text-neutral-500">{r.company || r.email}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {r.service || "—"}
                    {r.budget && <span className="block text-xs text-neutral-400">{r.budget}</span>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className={cx("px-4 py-3 whitespace-nowrap", isOverdue(r) ? "font-medium text-red-600" : "text-neutral-500")}>
                    {r.follow_up_on ? formatDate(r.follow_up_on) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

const NOTE_KINDS = [
  { value: "note", label: "Note" },
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "meeting", label: "Meeting" },
];

const digits = (phone) => (phone || "").replace(/[^\d]/g, "");

export function InquiryDetail() {
  const { id } = useParams();
  const { user } = useAdmin();
  const [row, setRow] = useState(null);
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState(null);
  const [note, setNote] = useState({ kind: "note", body: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [inq, ns] = await Promise.all([
      supabase.from("bc_inquiries").select("*").eq("id", id).maybeSingle(),
      supabase.from("bc_inquiry_notes").select("*").eq("inquiry_id", id).order("created_at", { ascending: false }),
    ]);
    if (inq.error || ns.error) setError(inq.error || ns.error);
    else if (!inq.data) setError("This inquiry no longer exists.");
    else {
      setRow(inq.data);
      setNotes(ns.data);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const addNote = async (kind, body) => {
    const { data, error } = await supabase
      .from("bc_inquiry_notes")
      .insert({ inquiry_id: Number(id), kind, body, author: user?.email })
      .select()
      .single();
    if (error) throw error;
    setNotes((n) => [data, ...n]);
  };

  const update = async (patch, logText) => {
    setError(null);
    const prev = row;
    setRow({ ...row, ...patch });
    const { error } = await supabase.from("bc_inquiries").update(patch).eq("id", id);
    if (error) {
      setRow(prev);
      setError(error);
      return;
    }
    if (logText) {
      try {
        await addNote("status", logText);
      } catch (e) {
        setError(e);
      }
    }
  };

  const submitNote = async (e) => {
    e.preventDefault();
    if (!note.body.trim()) return;
    setSaving(true);
    try {
      await addNote(note.kind, note.body.trim());
      setNote({ kind: note.kind, body: "" });
      // A logged call, email or meeting means the lead was contacted.
      if (row.status === "new" && note.kind !== "note") {
        await update({ status: "contacted" }, "Status: New → Contacted");
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this inquiry and its notes? This can't be undone.")) return;
    const { error } = await supabase.from("bc_inquiries").delete().eq("id", id);
    if (error) setError(error);
    else window.history.back();
  };

  if (!row) return error ? <ErrorBox error={error} /> : <Spinner />;

  const phone = digits(row.phone);
  const waNumber = phone.length === 10 ? `91${phone}` : phone;

  return (
    <div>
      <Link to="/admin/inquiries" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
        <ArrowLeft className="w-4 h-4" /> All inquiries
      </Link>
      <PageHeader
        title={row.name}
        subtitle={`${row.company ? row.company + " · " : ""}Received ${formatDate(row.created_at, true)}`}
        actions={
          <>
            <a href={`mailto:${row.email}?subject=${encodeURIComponent("Re: your inquiry to BuildCrew")}`}>
              <Button variant="secondary"><Mail className="w-4 h-4" /> Email</Button>
            </a>
            {phone && (
              <>
                <a href={`tel:${row.phone}`}>
                  <Button variant="secondary"><Phone className="w-4 h-4" /> Call</Button>
                </a>
                <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer">
                  <Button variant="secondary"><MessageCircle className="w-4 h-4" /> WhatsApp</Button>
                </a>
              </>
            )}
          </>
        }
      />
      <ErrorBox error={error} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div><dt className="text-xs text-neutral-500">Email</dt><dd className="break-all">{row.email}</dd></div>
              <div><dt className="text-xs text-neutral-500">Phone</dt><dd>{row.phone || "—"}</dd></div>
              <div><dt className="text-xs text-neutral-500">Service</dt><dd>{row.service || "—"}</dd></div>
              <div><dt className="text-xs text-neutral-500">Budget</dt><dd>{row.budget || "—"}</dd></div>
            </dl>
            <div className="mt-5 border-t border-neutral-100 pt-4">
              <div className="mb-1 text-xs text-neutral-500">Message</div>
              <p className="whitespace-pre-wrap text-sm text-neutral-800">{row.message}</p>
            </div>
            {row.source && <p className="mt-4 text-xs text-neutral-400">Sent from {row.source}</p>}
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">Activity</h2>
            <form onSubmit={submitNote} className="mb-6 space-y-2">
              <div className="flex gap-1.5">
                {NOTE_KINDS.map((k) => (
                  <button
                    key={k.value}
                    type="button"
                    onClick={() => setNote({ ...note, kind: k.value })}
                    className={cx("rounded-full px-3 py-1 text-xs", note.kind === k.value ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600")}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <Textarea value={note.body} onChange={(e) => setNote({ ...note, body: e.target.value })} placeholder="What happened? e.g. Called, they want a quote by Friday" rows={3} />
              <div className="flex justify-end">
                <Button type="submit" loading={saving} disabled={!note.body.trim()}>Add to activity</Button>
              </div>
            </form>
            {notes.length === 0 ? (
              <p className="text-sm text-neutral-500">No activity yet.</p>
            ) : (
              <ol className="space-y-4">
                {notes.map((n) => (
                  <li key={n.id} className="border-l-2 border-neutral-200 pl-4">
                    <div className="text-xs text-neutral-500">
                      <span className="font-medium uppercase tracking-wide text-neutral-700">{n.kind}</span> · {formatDate(n.created_at, true)}
                      {n.author && ` · ${n.author}`}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-800">{n.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <Field label="Status">
              <Select
                value={row.status}
                onChange={(e) => update({ status: e.target.value }, `Status: ${statusInfo(row.status).label} → ${statusInfo(e.target.value).label}`)}
              >
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={row.priority} onChange={(e) => update({ priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </Select>
            </Field>
            <Field label="Follow up on" hint={isOverdue(row) ? "Due — this lead is waiting on you." : undefined}>
              <div className="flex gap-2">
                <Input type="date" value={row.follow_up_on || ""} onChange={(e) => update({ follow_up_on: e.target.value || null })} />
                {row.follow_up_on && <Button variant="ghost" onClick={() => update({ follow_up_on: null })}>Clear</Button>}
              </div>
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {[1, 3, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-200"
                  onClick={() => {
                    const date = new Date();
                    date.setDate(date.getDate() + d);
                    update({ follow_up_on: date.toISOString().slice(0, 10) });
                  }}
                >
                  <CalendarClock className="w-3 h-3" /> +{d} day{d > 1 ? "s" : ""}
                </button>
              ))}
            </div>
            <ValueField value={row.estimated_value} onSave={(v) => update({ estimated_value: v })} />
          </Card>
          <Button variant="danger" className="w-full" onClick={remove}>
            <Trash2 className="w-4 h-4" /> Delete inquiry
          </Button>
        </div>
      </div>
    </div>
  );
}

function ValueField({ value, onSave }) {
  const [draft, setDraft] = useState(value ?? "");
  useEffect(() => setDraft(value ?? ""), [value]);
  const commit = () => {
    const n = draft === "" ? null : Number(draft);
    if (n !== null && Number.isNaN(n)) return;
    if (n !== (value === null ? null : Number(value))) onSave(n);
  };
  return (
    <Field label="Estimated value (₹)" hint="Used for the won / pipeline totals on the overview.">
      <Input type="number" min="0" step="500" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />
    </Field>
  );
}
