"use client";
import { deriveSegmentStatus, type Item, type TextSegment } from "../utils/analyze";

export function SourceCoveragePanel({ originalMessage, segments, items, activeQuote, onSelectSegment }: { originalMessage: string; segments: TextSegment[]; items: Item[]; activeItemId: string | null; activeQuote: string | null; onSelectSegment: (segment: TextSegment) => void }) {
  const map = new Map(items.map((item) => [item.id, item]));
  const missed = segments.filter((segment) => deriveSegmentStatus(segment, map) === "missed").length;
  const style = {
    confirmed: "border-emerald-200 bg-emerald-50",
    attention: "border-amber-200 bg-amber-50",
    excluded: "border-rose-200 bg-rose-50",
    missed: "border-dashed border-slate-400 bg-slate-100",
  };
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold">Original message &amp; missed-text view</h2>
      <p className="mt-1 text-xs text-slate-600">{missed ? `${missed} sentence(s) have no linked requirement.` : "Every sentence is linked to at least one requirement."}</p>
      {segments.length ? <ul className="mt-4 space-y-2">{segments.map((segment) => {
        const status = deriveSegmentStatus(segment, map);
        const text = activeQuote && segment.text.toLowerCase().includes(activeQuote.toLowerCase())
          ? segment.text.replace(new RegExp(`(${activeQuote.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "i"), "[$1]")
          : segment.text;
        return <li key={segment.id}><button className={`w-full rounded-lg border p-3 text-left text-sm ${style[status]}`} type="button" onClick={() => onSelectSegment(segment)}><span className="block text-xs font-semibold capitalize">{status === "missed" ? "Missed text" : status}</span>{text}</button></li>;
      })}</ul> : <p className="mt-3 whitespace-pre-wrap rounded bg-slate-50 p-3 text-sm">{originalMessage}</p>}
    </section>
  );
}
