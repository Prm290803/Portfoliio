// "Import from HTML" for projects: pick a project's .html file and its details
// fill the form. Nothing is saved until the admin clicks Save.
import { useRef, useState } from "react";
import { FileCode2 } from "lucide-react";
import { importProjectHtml } from "./htmlImport";
import { Button } from "./ui";

export function ImportHtmlButton({ onImported, children, variant = "secondary" }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      if (!/\.html?$/i.test(file.name) && file.type !== "text/html") throw new Error("Choose an .html file.");
      if (file.size > 5 * 1024 * 1024) throw new Error("That file is over 5 MB; is it really the project's HTML page?");
      onImported({ ...(await importProjectHtml(file)), fileName: file.name });
    } catch (e) {
      setError(e.message || "Couldn't read that file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button variant={variant} loading={busy} onClick={() => inputRef.current?.click()}>
        <FileCode2 className="w-4 h-4" /> {children || "Import from HTML"}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
      <input
        ref={inputRef}
        type="file"
        accept=".html,.htm,text/html"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </span>
  );
}

export function ImportSummary({ result, onDismiss }) {
  if (!result) return null;
  return (
    <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm text-blue-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">Filled from {result.fileName}. Check the details below, then save.</p>
          <p className="mt-1 text-blue-800">
            {result.found.length ? `Found: ${result.found.join(", ")}.` : "No project details were recognised in that file."}
          </p>
          {result.warnings.map((w) => (
            <p key={w} className="mt-1 text-amber-800">{w}</p>
          ))}
        </div>
        <button type="button" onClick={onDismiss} className="text-xs text-blue-700 hover:underline">
          Dismiss
        </button>
      </div>
    </div>
  );
}
