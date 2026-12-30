import type { Label } from "../utils/analyze";

const LABEL_STYLES: Record<Label, string> = {
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  unclear: "bg-amber-50 text-amber-900 border-amber-200",
  missing: "bg-slate-100 text-slate-700 border-slate-300",
  excluded: "bg-rose-50 text-rose-800 border-rose-200",
};

const LABEL_TEXT: Record<Label, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
  excluded: "Excluded",
};

export function StatusBadge({ label }: { label: Label }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${LABEL_STYLES[label]}`}
    >
      {LABEL_TEXT[label]}
    </span>
  );
}
