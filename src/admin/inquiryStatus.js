// Inquiry pipeline stages, in order. Keep in sync with the check constraint on
// public.bc_inquiries.status in supabase/migrations.
export const STATUSES = [
  { value: "new", label: "New", color: "bg-blue-100 text-blue-800" },
  { value: "contacted", label: "Contacted", color: "bg-amber-100 text-amber-800" },
  { value: "in_discussion", label: "In discussion", color: "bg-purple-100 text-purple-800" },
  { value: "proposal_sent", label: "Proposal sent", color: "bg-indigo-100 text-indigo-800" },
  { value: "won", label: "Won", color: "bg-green-100 text-green-800" },
  { value: "lost", label: "Lost", color: "bg-neutral-200 text-neutral-700" },
  { value: "spam", label: "Spam", color: "bg-red-100 text-red-700" },
];

export const OPEN_STATUSES = ["new", "contacted", "in_discussion", "proposal_sent"];

export const statusInfo = (value) => STATUSES.find((s) => s.value === value) || STATUSES[0];

export const PRIORITIES = [
  { value: "high", label: "High", color: "text-red-600" },
  { value: "normal", label: "Normal", color: "text-neutral-600" },
  { value: "low", label: "Low", color: "text-neutral-400" },
];
