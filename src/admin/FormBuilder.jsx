// Renders an edit form from a list of field descriptions, so projects,
// services and team members share one editor. See schemas.js.
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Film, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button, Field, Input, Select, Textarea, cx } from "./ui";
import { MAX_VIDEO_MB, uploadImage, uploadVideo } from "./media";
import { parseVideo } from "../lib/video";

const move = (arr, from, to) => {
  if (to < 0 || to >= arr.length) return arr;
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

function useUpload(folder) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async (files) => {
    setBusy(true);
    setError(null);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadImage(f, folder));
      return urls;
    } catch (e) {
      setError(e.message || "Upload failed");
      return [];
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

function ImageField({ value, onChange, folder }) {
  const inputRef = useRef(null);
  const { busy, error, run } = useUpload(folder);
  return (
    <div>
      <div className="flex items-start gap-4">
        <div className="w-40 aspect-video rounded-lg border border-dashed border-neutral-300 bg-neutral-50 overflow-hidden grid place-items-center">
          {value ? (
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-6 h-6 text-neutral-400" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" loading={busy} onClick={() => inputRef.current?.click()}>
              {value ? "Replace" : "Upload"}
            </Button>
            {value && (
              <Button variant="ghost" size="sm" onClick={() => onChange("")}>
                Remove
              </Button>
            )}
          </div>
          <Input
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="…or paste an image URL"
          />
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const [url] = await run([...e.target.files]);
          if (url) onChange(url);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function ImagesField({ value = [], onChange, folder }) {
  const inputRef = useRef(null);
  const { busy, error, run } = useUpload(folder);
  const [paste, setPaste] = useState("");
  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {value.map((url, i) => (
          <div key={url + i} className="group relative aspect-video rounded-lg overflow-hidden border border-neutral-200 bg-neutral-50">
            <img src={url} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 flex items-end justify-between p-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 bg-gradient-to-t from-black/50 to-transparent transition-opacity">
              <div className="flex gap-1">
                <button type="button" aria-label="Move left" className="rounded bg-white/90 p-1" onClick={() => onChange(move(value, i, i - 1))}>
                  <ArrowUp className="w-3 h-3 -rotate-90" />
                </button>
                <button type="button" aria-label="Move right" className="rounded bg-white/90 p-1" onClick={() => onChange(move(value, i, i + 1))}>
                  <ArrowDown className="w-3 h-3 -rotate-90" />
                </button>
              </div>
              <button type="button" aria-label="Remove image" className="rounded bg-white/90 p-1 text-red-600" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <X className="w-3 h-3" />
              </button>
            </div>
            {i === 0 && <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">First</span>}
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="aspect-video rounded-lg border border-dashed border-neutral-300 hover:border-neutral-900 grid place-items-center text-neutral-500 text-xs"
        >
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <span className="flex flex-col items-center gap-1"><ImagePlus className="w-5 h-5" />Add images</span>}
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <Input value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="…or paste an image URL" />
        <Button
          variant="secondary"
          onClick={() => {
            if (paste.trim()) onChange([...value, paste.trim()]);
            setPaste("");
          }}
        >
          Add
        </Button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (e) => {
          const urls = await run([...e.target.files]);
          if (urls.length) onChange([...value, ...urls]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function TagsField({ value = [], onChange, placeholder }) {
  const [draft, setDraft] = useState("");
  const add = (text) => {
    const parts = text.split(",").map((t) => t.trim()).filter(Boolean).filter((t) => !value.includes(t));
    if (parts.length) onChange([...value, ...parts]);
    setDraft("");
  };
  return (
    <div className="rounded-lg border border-neutral-300 bg-white p-2 focus-within:border-neutral-900">
      <div className="flex flex-wrap gap-1.5">
        {value.map((t, i) => (
          <span key={t + i} className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-2 py-1 text-xs text-neutral-800">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => draft && add(draft)}
          placeholder={value.length ? "" : placeholder || "Type and press Enter"}
          className="flex-1 min-w-32 px-1 py-1 text-sm outline-none"
        />
      </div>
    </div>
  );
}

function LinesField({ value = [], onChange, placeholder }) {
  return (
    <div className="space-y-2">
      {value.map((line, i) => (
        <div key={i} className="flex gap-2">
          <Input value={line} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} placeholder={placeholder} />
          <RowControls index={i} length={value.length} onMove={(to) => onChange(move(value, i, to))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => onChange([...value, ""])}>
        <Plus className="w-3.5 h-3.5" /> Add
      </Button>
    </div>
  );
}

function RowControls({ index, length, onMove, onRemove }) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button variant="ghost" size="sm" aria-label="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}>
        <ArrowUp className="w-3.5 h-3.5" />
      </Button>
      <Button variant="ghost" size="sm" aria-label="Move down" disabled={index === length - 1} onClick={() => onMove(index + 1)}>
        <ArrowDown className="w-3.5 h-3.5" />
      </Button>
      <Button variant="ghost" size="sm" aria-label="Remove" onClick={onRemove}>
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

// Demo videos: each has a title and either an uploaded file or a YouTube /
// Vimeo / .mp4 link.
function VideosField({ value = [], onChange, folder }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [link, setLink] = useState("");
  const set = (i, patch) => onChange(value.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    if (!parseVideo(url)) {
      setError("That doesn't look like a YouTube, Vimeo or video file link.");
      return;
    }
    setError(null);
    onChange([...value, { title: `Video ${value.length + 1}`, url }]);
    setLink("");
  };

  return (
    <div className="space-y-3">
      {value.map((v, i) => {
        const info = parseVideo(v.url);
        return (
          <div key={i} className="flex gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="grid h-16 w-28 shrink-0 place-items-center overflow-hidden rounded-md bg-neutral-900 text-white">
              {info?.thumb ? (
                <img src={info.thumb} alt="" className="h-full w-full object-cover" />
              ) : info?.kind === "file" ? (
                <video src={info.src} muted preload="metadata" className="h-full w-full object-cover" />
              ) : (
                <Film className="h-5 w-5" />
              )}
            </div>
            <div className="grid flex-1 gap-2">
              <Input value={v.title || ""} placeholder="Title, e.g. One club (1:42)" aria-label="Video title" onChange={(e) => set(i, { title: e.target.value })} />
              <Input value={v.url || ""} placeholder="https://…" aria-label="Video link" onChange={(e) => set(i, { url: e.target.value })} />
              {!info && <span className="text-xs text-red-600">This link can't be played.</span>}
            </div>
            <RowControls index={i} length={value.length} onMove={(to) => onChange(move(value, i, to))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" loading={busy} onClick={() => inputRef.current?.click()}>
          <Film className="w-3.5 h-3.5" /> Upload video (up to {MAX_VIDEO_MB} MB)
        </Button>
        <div className="flex min-w-64 flex-1 gap-2">
          <Input value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLink())} placeholder="…or paste a YouTube, Vimeo or .mp4 link" />
          <Button variant="secondary" size="sm" onClick={addLink}>Add</Button>
        </div>
      </div>
      {busy && <p className="text-xs text-neutral-500">Uploading… large videos can take a minute.</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setError(null);
          try {
            const url = await uploadVideo(file, `${folder}/videos`);
            onChange([...value, { title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), url }]);
          } catch (err) {
            setError(err.message || "Upload failed");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

function ObjListField({ value = [], onChange, fields, addLabel }) {
  const blank = Object.fromEntries(fields.map((f) => [f.key, ""]));
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
          <div className="flex gap-3">
            <div className="flex-1 grid gap-2">
              {fields.map((f) => {
                const Comp = f.type === "textarea" ? Textarea : Input;
                return (
                  <Comp
                    key={f.key}
                    value={item[f.key] ?? ""}
                    placeholder={f.label}
                    aria-label={f.label}
                    className={f.type === "textarea" ? "min-h-16" : ""}
                    onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, [f.key]: e.target.value } : v)))}
                  />
                );
              })}
            </div>
            <RowControls index={i} length={value.length} onMove={(to) => onChange(move(value, i, to))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => onChange([...value, { ...blank }])}>
        <Plus className="w-3.5 h-3.5" /> {addLabel || "Add"}
      </Button>
    </div>
  );
}

function KeyValueField({ value = {}, onChange }) {
  const entries = Object.entries(value || {});
  const set = (next) => onChange(Object.fromEntries(next.filter(([k]) => k !== undefined)));
  return (
    <div className="space-y-2">
      {entries.map(([k, v], i) => (
        <div key={i} className="flex gap-2">
          <Input value={k} placeholder="Name (e.g. seoScore)" onChange={(e) => set(entries.map((en, j) => (j === i ? [e.target.value, en[1]] : en)))} />
          <Input value={v} placeholder="Value (e.g. 92/100)" onChange={(e) => set(entries.map((en, j) => (j === i ? [en[0], e.target.value] : en)))} />
          <Button variant="ghost" size="sm" aria-label="Remove" onClick={() => set(entries.filter((_, j) => j !== i))}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => set([...entries, [`metric${entries.length + 1}`, ""]])}>
        <Plus className="w-3.5 h-3.5" /> Add
      </Button>
    </div>
  );
}

function FieldInput({ field, value, onChange, folder }) {
  switch (field.type) {
    case "textarea":
      return <Textarea value={value ?? ""} rows={field.rows || 4} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />;
    case "select":
      return (
        <Select value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          {!field.required && <option value="">—</option>}
          {field.options.map((o) => (
            <option key={o.value ?? o} value={o.value ?? o}>
              {o.label ?? o}
            </option>
          ))}
        </Select>
      );
    case "combo":
      return (
        <>
          <Input list={`dl-${field.key}`} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />
          <datalist id={`dl-${field.key}`}>
            {field.options.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </>
      );
    case "image":
      return <ImageField value={value} onChange={onChange} folder={folder} />;
    case "images":
      return <ImagesField value={value || []} onChange={onChange} folder={folder} />;
    case "tags":
      return <TagsField value={value || []} onChange={onChange} placeholder={field.placeholder} />;
    case "lines":
      return <LinesField value={value || []} onChange={onChange} placeholder={field.placeholder} />;
    case "objlist":
      return <ObjListField value={value || []} onChange={onChange} fields={field.fields} addLabel={field.addLabel} />;
    case "videos":
      return <VideosField value={value || []} onChange={onChange} folder={folder} />;
    case "keyvalue":
      return <KeyValueField value={value || {}} onChange={onChange} />;
    default:
      return <Input type={field.type === "url" ? "url" : "text"} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} required={field.required} />;
  }
}

const SIMPLE = ["text", "url", "textarea", "select", "combo"];

// sections: [{ title, fields: [{ key, label, type, ... }] }]
export default function FormBuilder({ sections, value, onChange, folder }) {
  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section key={section.title} className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">{section.title}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {section.fields.map((field) => (
              <div key={field.key} className={cx(field.wide !== false && ["textarea", "image", "images", "videos", "tags", "lines", "objlist", "keyvalue"].includes(field.type) ? "md:col-span-2" : "", field.wide && "md:col-span-2")}>
                <Field label={field.label} hint={field.hint} required={field.required} asLabel={SIMPLE.includes(field.type || "text")}>
                  <FieldInput field={field} value={value[field.key]} onChange={(v) => onChange({ ...value, [field.key]: v })} folder={folder} />
                </Field>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
