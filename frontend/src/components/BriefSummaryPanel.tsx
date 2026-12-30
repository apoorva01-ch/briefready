"use client";
import { useState } from "react";
import { formatBriefText, type Item, type TextSegment } from "../utils/analyze";

export function BriefSummaryPanel({ items, mode, missedSegments, checkedIds, onToggleDeliverable }: { items: Item[]; mode: "ai" | "fallback"; missedSegments: TextSegment[]; checkedIds: Set<string>; onToggleDeliverable: (id: string) => void }) {
  const [copyStatus, setCopyStatus] = useState("idle");
  const [preview, setPreview] = useState(false);
  const confirmed = items.filter((item) => item.label === "confirmed");
  const questions = items.filter((item) => (item.label === "unclear" || item.label === "missing") && item.question).sort((a, b) => a.priority - b.priority);
  const text = formatBriefText(items, checkedIds, mode, missedSegments);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopyStatus("copied"); } catch { setCopyStatus("error"); }
  }
  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-bold">Deliverables checklist</h2>{confirmed.length ? <ul className="mt-3 space-y-2">{confirmed.map((item) => <li key={item.id}><label className="flex gap-2 rounded border p-2 text-sm"><input type="checkbox" checked={checkedIds.has(item.id)} onChange={() => onToggleDeliverable(item.id)} /><span>{item.detail}</span></label></li>)}</ul> : <p className="mt-3 text-sm text-slate-600">No confirmed deliverables yet.</p>}</section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-bold">Client questions</h2>{questions.length ? <ol className="mt-3 space-y-2">{questions.map((item, index) => <li className="rounded bg-slate-50 p-3 text-sm" key={item.id}>Q{index + 1} [P{item.priority}] {item.question}</li>)}</ol> : <p className="mt-3 text-sm text-slate-600">No open questions.</p>}</section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-bold">Export brief</h2><div className="mt-3 flex gap-2"><button className="flex-1 rounded bg-blue-700 px-4 py-2 font-semibold text-white" type="button" onClick={copy}>{copyStatus === "copied" ? "Copied!" : copyStatus === "error" ? "Copy failed" : "Copy brief"}</button><button className="rounded border px-3 py-2" type="button" onClick={() => setPreview((value) => !value)}>Preview</button></div>{preview && <textarea className="mt-3 h-56 w-full rounded border p-3 text-xs" readOnly value={text} />}</section>
    </div>
  );
}
