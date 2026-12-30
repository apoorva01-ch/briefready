import type { Label } from "../utils/analyze";

export function StatusBadge({ label }: { label: Label }) {
  const style =
    label === "confirmed" ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : label === "unclear" ? "border-amber-200 bg-amber-50 text-amber-900"
    : label === "excluded" ? "border-rose-200 bg-rose-50 text-rose-800"
    : "border-slate-300 bg-slate-100 text-slate-700";
  return <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}>{label}</span>;
}
