// List + edit screens for projects, services and team members.
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { CONTENT } from "./schemas";
import FormBuilder from "./FormBuilder";
import { ImportHtmlButton, ImportSummary } from "./ImportHtml";
import { mergeImported } from "./htmlImport";
import { Button, Card, Empty, ErrorBox, PageHeader, Spinner, cx, formatDate } from "./ui";

export function ContentList({ kind }) {
  const cfg = CONTENT[kind];
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(cfg.table).select(cfg.select).order("sort_order").order("id");
    if (error) setError(error);
    else setRows(data);
  }, [cfg]);

  useEffect(() => {
    setRows(null);
    setError(null);
    load();
  }, [load]);

  const reorder = async (from, to) => {
    if (to < 0 || to >= rows.length) return;
    const next = [...rows];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setRows(next);
    const changed = next.map((r, i) => ({ id: r.id, sort_order: i })).filter((r, i) => next[i].sort_order !== i);
    const results = await Promise.all(changed.map((r) => supabase.from(cfg.table).update({ sort_order: r.sort_order }).eq("id", r.id)));
    const failed = results.find((r) => r.error);
    if (failed) setError(failed.error);
    load();
  };

  const togglePublished = async (row) => {
    setBusyId(row.id);
    const { error } = await supabase.from(cfg.table).update({ published: !row.published }).eq("id", row.id);
    setBusyId(null);
    if (error) setError(error);
    else setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, published: !r.published } : r)));
  };

  return (
    <div>
      <PageHeader
        title={cfg.label}
        subtitle={`Changes appear on the website as soon as you save. Hidden ${cfg.label.toLowerCase()} stay here but aren't shown on the site.`}
        actions={
          <>
            {kind === "projects" && (
              <ImportHtmlButton onImported={(imported) => navigate("/admin/projects/new", { state: { imported } })}>
                New from HTML file
              </ImportHtmlButton>
            )}
            <Link to={`/admin/${kind}/new`}>
              <Button>
                <Plus className="w-4 h-4" /> New {cfg.singular}
              </Button>
            </Link>
          </>
        }
      />
      <ErrorBox error={error} />
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Card>
          <Empty>No {cfg.label.toLowerCase()} yet.</Empty>
        </Card>
      ) : (
        <Card className="divide-y divide-neutral-100">
          {rows.map((row, i) => {
            const img = cfg.listImage(row);
            return (
              <div key={row.id} className={cx("flex items-center gap-4 p-3", !row.published && "opacity-60")}>
                <div className="flex flex-col">
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => reorder(i, i - 1)} className="p-1 text-neutral-400 hover:text-neutral-900 disabled:opacity-30">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => reorder(i, i + 1)} className="p-1 text-neutral-400 hover:text-neutral-900 disabled:opacity-30">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                {kind !== "services" && (
                  <div className="w-16 h-12 shrink-0 overflow-hidden rounded-md bg-neutral-100">
                    {img && <img src={img} alt="" className="w-full h-full object-cover" loading="lazy" />}
                  </div>
                )}
                <Link to={`/admin/${kind}/${row.id}`} className="min-w-0 flex-1">
                  <div className="truncate font-medium text-neutral-900 hover:underline">{cfg.listTitle(row)}</div>
                  <div className="truncate text-xs text-neutral-500">
                    {cfg.listSubtitle(row)}
                    {row.updated_at && ` · edited ${formatDate(row.updated_at)}`}
                  </div>
                </Link>
                {!row.published && <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">Hidden</span>}
                <Button variant="ghost" size="sm" loading={busyId === row.id} onClick={() => togglePublished(row)} title={row.published ? "Hide from site" : "Show on site"}>
                  {row.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </Button>
                <a href={cfg.publicPath(row)} target="_blank" rel="noreferrer" title="View on site" className="p-2 text-neutral-400 hover:text-neutral-900">
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

export function ContentEdit({ kind }) {
  const cfg = CONTENT[kind];
  const { id } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const location = useLocation();
  const startImport = isNew ? location.state?.imported : null;
  const [form, setForm] = useState(() => (isNew ? (startImport ? mergeImported(cfg.blank(), startImport.project, true) : cfg.blank()) : null));
  const [importResult, setImportResult] = useState(startImport || null);
  const [overwrite, setOverwrite] = useState(false);
  const [published, setPublished] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(Boolean(startImport));
  const [savedAt, setSavedAt] = useState(null);

  useEffect(() => {
    if (isNew) return;
    supabase
      .from(cfg.table)
      .select(cfg.select)
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error);
        else if (!data) setError(`This ${cfg.singular} no longer exists.`);
        else {
          setForm(cfg.toForm(data));
          setPublished(data.published);
        }
      });
  }, [cfg, id, isNew]);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const save = async () => {
    const problem = cfg.validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const row = { ...cfg.toRow(form), published };
    let result;
    if (isNew) {
      const { data: last } = await supabase.from(cfg.table).select("sort_order").order("sort_order", { ascending: false }).limit(1);
      result = await supabase
        .from(cfg.table)
        .insert({ ...row, sort_order: (last?.[0]?.sort_order ?? -1) + 1 })
        .select("id")
        .single();
    } else {
      result = await supabase.from(cfg.table).update(row).eq("id", id).select("id").single();
    }
    setSaving(false);
    if (result.error) {
      setError(result.error.code === "23505" ? "That web address is already used by another service." : result.error);
      return;
    }
    setDirty(false);
    setSavedAt(new Date());
    if (isNew) navigate(`/admin/${kind}/${result.data.id}`, { replace: true });
  };

  const remove = async () => {
    if (!window.confirm(`Delete this ${cfg.singular}? This can't be undone.`)) return;
    const { error } = await supabase.from(cfg.table).delete().eq("id", id);
    if (error) setError(error);
    else {
      setDirty(false);
      navigate(`/admin/${kind}`);
    }
  };

  if (!form) {
    return error ? <ErrorBox error={error} /> : <Spinner />;
  }

  return (
    <div className="pb-24">
      <Link to={`/admin/${kind}`} className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
        <ArrowLeft className="w-4 h-4" /> All {cfg.label.toLowerCase()}
      </Link>
      <PageHeader
        title={isNew ? `New ${cfg.singular}` : form.title || form.name || `Edit ${cfg.singular}`}
        actions={
          !isNew && (
            <Button variant="danger" onClick={remove}>
              <Trash2 className="w-4 h-4" /> Delete
            </Button>
          )
        }
      />
      <ErrorBox error={error} />
      {kind === "projects" && (
        <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-neutral-300 bg-white px-5 py-4">
          <ImportHtmlButton
            onImported={(result) => {
              setForm((f) => mergeImported(f, result.project, overwrite));
              setImportResult(result);
              setDirty(true);
              setSavedAt(null);
            }}
          />
          <label className="flex items-center gap-2 text-sm text-neutral-600">
            <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} className="h-4 w-4 accent-neutral-900" />
            Replace fields that are already filled
          </label>
          <span className="text-xs text-neutral-500">Pick the project's .html file and its details fill in below.</span>
        </div>
      )}
      <ImportSummary result={importResult} onDismiss={() => setImportResult(null)} />
      <FormBuilder
        sections={cfg.sections}
        value={form}
        folder={cfg.folder}
        onChange={(next) => {
          setForm(next);
          setDirty(true);
          setSavedAt(null);
        }}
      />

      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => {
                setPublished(e.target.checked);
                setDirty(true);
              }}
              className="h-4 w-4 accent-neutral-900"
            />
            Show on website
          </label>
          <div className="flex items-center gap-3">
            <span className="text-xs text-neutral-500">{dirty ? "Unsaved changes" : savedAt ? "Saved" : ""}</span>
            <Button onClick={save} loading={saving}>
              {isNew ? `Create ${cfg.singular}` : "Save changes"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
