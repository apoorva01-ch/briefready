"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BriefSummaryPanel } from "../components/BriefSummaryPanel";
import { RequirementCard } from "../components/RequirementCard";
import { SourceCoveragePanel } from "../components/SourceCoveragePanel";
import { analyzeMessage, checkBackendHealth, deriveSegmentStatus, maskSensitiveData, type Item, type Label, type TextSegment } from "../utils/analyze";

const MAX_LENGTH = 4000;
const SAMPLES = [
  { title: "English sample", text: "We need a modern 5-page marketing site with a contact form and gallery. Maybe add a blog later. Do not include payment functionality." },
  { title: "Negation & maybe", text: "We need a home page and quote form. Maybe we need login. Do not include payment functionality." },
  { title: "Hinglish sample", text: "Humein ek simple bakery website chahiye with home, menu aur contact page. Online order form zaroor chahiye. Shayad blog baad mein add karenge. Payment gateway nahi chahiye aur login mat daalna." },
];

export default function Home() {
  const [message, setMessage] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [coverage, setCoverage] = useState<TextSegment[]>([]);
  const [mode, setMode] = useState<"ai" | "fallback">("ai");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [maskPii, setMaskPii] = useState(true);
  const [filter, setFilter] = useState<"all" | Label>("all");
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [backendStatus, setBackendStatus] = useState("Checking API...");

  useEffect(() => {
    checkBackendHealth().then((health) => setBackendStatus(health.aiConfigured ? "API & Gemini AI ready" : "API online (fallback mode)")).catch(() => setBackendStatus("Backend API offline"));
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice(""); setLoading(true); setActiveItemId(null); setActiveQuote(null);
    let textToSend = message;
    if (maskPii) textToSend = maskSensitiveData(message).maskedText;
    analyzeMessage(textToSend).then((result) => {
      setItems(result.items); setCoverage(result.coverage ?? []); setMode(result.mode); setNotice(result.notice ?? "");
      setSubmittedMessage(textToSend.trim()); setChecked(new Set());
    }).catch((requestError) => {
      setItems([]); setCoverage([]); setSubmittedMessage("");
      setError(requestError instanceof Error ? requestError.message : "Something went wrong.");
    }).finally(() => setLoading(false));
  }

  function saveItem(updated: Item) {
    setItems((current) => current.map((item) => item.id === updated.id ? updated : item));
  }
  const counts = {
    confirmed: items.filter((item) => item.label === "confirmed").length,
    unclear: items.filter((item) => item.label === "unclear").length,
    missing: items.filter((item) => item.label === "missing").length,
    excluded: items.filter((item) => item.label === "excluded").length,
  };
  const visible = filter === "all" ? items : items.filter((item) => item.label === filter);
  const map = new Map(items.map((item) => [item.id, item]));
  const missed = coverage.filter((segment) => deriveSegmentStatus(segment, map) === "missed");

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8"><p className="text-sm font-semibold uppercase text-blue-700">BriefReady</p><h1 className="mt-1 text-3xl font-bold sm:text-4xl">Turn a client request into a clear brief</h1><p className="mt-2 max-w-3xl text-slate-600">English or Hinglish request analysis with editing, guard checks, source traceability and Copy Brief.</p><p className="mt-3 text-xs font-semibold text-slate-700">{backendStatus}</p></header>
        <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={handleSubmit}>
          <div className="mb-2 flex flex-wrap justify-between gap-2"><label className="font-semibold" htmlFor="client-message">Client request</label><div className="flex flex-wrap gap-2">{SAMPLES.map((sample) => <button key={sample.title} type="button" className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-800" onClick={() => setMessage(sample.text)}>{sample.title}</button>)}</div></div>
          <textarea id="client-message" className="min-h-40 w-full rounded-lg border border-slate-300 p-3" maxLength={MAX_LENGTH} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Paste an English or Hinglish client message..." />
          <div className="mt-2 flex flex-wrap justify-between gap-3 text-sm text-slate-600"><span>{message.length} / {MAX_LENGTH}</span><label><input type="checkbox" checked={maskPii} onChange={(event) => setMaskPii(event.target.checked)} /> Mask emails &amp; phones before sending</label></div>
          <div className="mt-5 flex gap-3"><button className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white disabled:opacity-60" disabled={!message.trim() || loading} type="submit">{loading ? "Analyzing request..." : "Create brief"}</button>{message && <button className="rounded-lg border px-4 py-2.5" type="button" onClick={() => { setMessage(""); setSubmittedMessage(""); setItems([]); setCoverage([]); setError(""); setNotice(""); }}>Clear</button>}</div>
        </form>
        {notice && <p className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm">{notice}</p>}
        {error && <p className="mt-4 rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900" role="alert">Error: {error}</p>}
        {items.length === 0 && !loading && !error && <section className="mt-8 rounded-xl border border-dashed bg-white p-8 text-center"><h2 className="font-semibold">No brief generated yet</h2><p className="mt-1 text-sm text-slate-600">Choose a sample or paste a client message.</p></section>}
        {items.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap justify-between gap-3 rounded-xl border bg-white p-4 text-sm"><span>{counts.confirmed} confirmed · {counts.unclear} unclear · {counts.missing} missing · {counts.excluded} excluded · {missed.length} missed</span><div className="flex flex-wrap gap-1">{(["all","confirmed","unclear","missing","excluded"] as const).map((option) => <button key={option} type="button" className={`rounded-full border px-3 py-1 ${filter === option ? "bg-blue-700 text-white" : "bg-slate-50"}`} onClick={() => setFilter(option)}>{option}</button>)}</div></div>
            <div className="grid gap-6 lg:grid-cols-12">
              <section className="space-y-3 lg:col-span-7"><h2 className="text-xl font-bold">Brief requirements</h2><ul className="space-y-3">{visible.map((item) => <RequirementCard key={item.id} item={item} isActive={activeItemId === item.id} onSave={saveItem} onSelectQuote={(selected) => { setActiveItemId(selected.id); setActiveQuote(selected.quote); }} />)}</ul></section>
              <aside className="space-y-5 lg:col-span-5">{submittedMessage && <SourceCoveragePanel originalMessage={submittedMessage} segments={coverage} items={items} activeItemId={activeItemId} activeQuote={activeQuote} onSelectSegment={(segment) => { const id = segment.itemIds[0] ?? null; setActiveItemId(id); setActiveQuote(id ? items.find((item) => item.id === id)?.quote ?? null : null); }} />}<BriefSummaryPanel items={items} mode={mode} missedSegments={missed} checkedIds={checked} onToggleDeliverable={(id) => setChecked((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })} /></aside>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
