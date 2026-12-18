/* eslint-disable react-refresh/only-export-components */
// Small building blocks shared by the dashboard screens.
import { Loader2 } from "lucide-react";

export const cx = (...c) => c.filter(Boolean).join(" ");

export function Button({ variant = "primary", size = "md", loading, className, children, ...props }) {
  const variants = {
    primary: "bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-400",
    secondary: "bg-white text-neutral-900 border border-neutral-300 hover:border-neutral-900 disabled:text-neutral-400",
    ghost: "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100",
    danger: "bg-white text-red-600 border border-red-200 hover:bg-red-50",
  };
  const sizes = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm" };
  return (
    <button
      type="button"
      disabled={loading || props.disabled}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

const inputBase =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900";

export const Input = ({ className, ...props }) => <input className={cx(inputBase, className)} {...props} />;
export const Textarea = ({ className, ...props }) => (
  <textarea className={cx(inputBase, "min-h-24 resize-y", className)} {...props} />
);
export const Select = ({ className, children, ...props }) => (
  <select className={cx(inputBase, "pr-8", className)} {...props}>
    {children}
  </select>
);

// Use asLabel={false} for groups with several controls (buttons, lists), so a
// click on the caption doesn't trigger the first button inside.
export function Field({ label, hint, required, asLabel = true, children }) {
  const Tag = asLabel ? "label" : "div";
  return (
    <Tag className="block">
      <span className="mb-1.5 block text-sm font-medium text-neutral-800">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
    </Tag>
  );
}

export function Card({ className, children }) {
  return <div className={cx("rounded-xl border border-neutral-200 bg-white", className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center gap-2 py-12 justify-center text-sm text-neutral-500">
      <Loader2 className="w-4 h-4 animate-spin" /> {label}
    </div>
  );
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {typeof error === "string" ? error : error.message || "Something went wrong."}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="py-12 text-center text-sm text-neutral-500">{children}</div>;
}

export const formatDate = (value, withTime = false) => {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};
