"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BriefSummaryPanel } from "../components/BriefSummaryPanel";
import { RequirementCard } from "../components/RequirementCard";
import { SourceCoveragePanel } from "../components/SourceCoveragePanel";
import {
  analyzeMessage,
  checkBackendHealth,
  deriveSegmentStatus,
  maskSensitiveData,
  type Item,
  type Label,
  type TextSegment,
} from "../utils/analyze";

const MAX_LENGTH = 4000;

const SAMPLES = [
  {
    id: "english",
    title: "English sample",
    text: "We need a modern 5-page marketing site with a contact form and gallery. Maybe add a blog later. Do not include payment functionality. Our team will share the copy and images. Also please keep the footer clean with our office hours.",
  },
  {
    id: "guard",
    title: "Negation & maybe",
    text: "We need a home page and services page with a quote request form. Maybe we need login. Do not include payment functionality. We are not sure about the launch deadline yet.",
  },
  {
    id: "hinglish",
    title: "Hinglish sample",
    text: "Humein ek simple bakery website chahiye with home, menu aur contact page. Online order form zaroor chahiye. Shayad blog baad mein add karenge. Payment gateway nahi chahiye aur login mat daalna. Launch jaldi karna hai, budget abhi decide nahi hua.",
  },
] as const;

type FilterOption = "all" | Label;

export default function Home() {
  const [message, setMessage] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [coverage, setCoverage] = useState<TextSegment[]>([]);
  const [mode, setMode] = useState<"ai" | "fallback">("ai");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [maskPii, setMaskPii] = useState(true);
  const [maskSummary, setMaskSummary] = useState("");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [checkedDeliverableIds, setCheckedDeliverableIds] = useState<Set<string>>(
    () => new Set()
  );
  const [backendStatus, setBackendStatus] = useState<
    "checking" | "online-ai" | "online-fallback" | "offline"
  >("checking");

  useEffect(() => {
    let active = true;
    checkBackendHealth()
      .then((health) => {
        if (!active) return;
        setBackendStatus(health.aiConfigured ? "online-ai" : "online-fallback");
      })
      .catch(() => {
        if (!active) return;
        setBackendStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setMaskSummary("");
    setActiveItemId(null);
    setActiveQuote(null);
    setFilter("all");
    setIsLoading(true);

    let textToSend = message;
    if (maskPii) {
      const masked = maskSensitiveData(message);
      textToSend = masked.maskedText;
      if (masked.emailsMasked > 0 || masked.phonesMasked > 0) {
        setMaskSummary(
          `Privacy check masked ${masked.emailsMasked} email${masked.emailsMasked === 1 ? "" : "s"} and ${masked.phonesMasked} phone number${masked.phonesMasked === 1 ? "" : "s"} before sending.`
        );
      }
    }

    try {
      const result = await analyzeMessage(textToSend);
      setItems(result.items);
      setCoverage(result.coverage ?? []);
      setMode(result.mode);
      setNotice(result.notice || "");
      setSubmittedMessage(textToSend.trim());
      setCheckedDeliverableIds(new Set());
      setBackendStatus(
        result.mode === "ai" ? "online-ai" : "online-fallback"
      );
    } catch (requestError) {
      setItems([]);
      setCoverage([]);
      setSubmittedMessage("");
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSaveItem(updated: Item) {
    setItems((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    );
    if (updated.label !== "confirmed") {
      setCheckedDeliverableIds((current) => {
        const next = new Set(current);
        next.delete(updated.id);
        return next;
      });
    }
  }

  function handleToggleDeliverable(id: string) {
    setCheckedDeliverableIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleSelectQuote(item: Item) {
    setActiveItemId(item.id);
    setActiveQuote(item.quote);
  }

  function handleSelectSegment(segment: TextSegment) {
    const firstId = segment.itemIds[0] ?? null;
    if (!firstId) {
      setActiveItemId(null);
      setActiveQuote(null);
      return;
    }
    const target = items.find((item) => item.id === firstId);
    setActiveItemId(firstId);
    setActiveQuote(target?.quote ?? null);
  }

  function handleClear() {
    setMessage("");
    setSubmittedMessage("");
    setItems([]);
    setCoverage([]);
    setNotice("");
    setError("");
    setMaskSummary("");
    setActiveItemId(null);
    setActiveQuote(null);
    setFilter("all");
    setCheckedDeliverableIds(new Set());
  }

  const counts = {
    confirmed: items.filter((item) => item.label === "confirmed").length,
    unclear: items.filter((item) => item.label === "unclear").length,
    missing: items.filter((item) => item.label === "missing").length,
    excluded: items.filter((item) => item.label === "excluded").length,
  };

  const itemsById = new Map(items.map((item) => [item.id, item]));
  const missedSegments = coverage.filter(
    (segment) => deriveSegmentStatus(segment, itemsById) === "missed"
  );

  const visibleItems =
    filter === "all" ? items : items.filter((item) => item.label === filter);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
              BriefReady
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              Turn a client request into a clear brief
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Paste an English or Hinglish request. BriefReady extracts
              requirements, verifies quotes against the original message, guards
              against &ldquo;maybe&rdquo; and negations, flags missed text, and
              builds an editable brief.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              backendStatus === "online-ai"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : backendStatus === "online-fallback"
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : backendStatus === "offline"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                backendStatus === "online-ai"
                  ? "bg-emerald-500"
                  : backendStatus === "online-fallback"
                    ? "bg-amber-500"
                    : backendStatus === "offline"
                      ? "bg-rose-500"
                      : "bg-slate-400"
              }`}
            />
            {backendStatus === "online-ai" && "API & Gemini AI ready"}
            {backendStatus === "online-fallback" && "API online (fallback mode)"}
            {backendStatus === "offline" && "Backend API offline"}
            {backendStatus === "checking" && "Checking API..."}
          </div>
        </header>

        <form
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          onSubmit={handleSubmit}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="font-semibold text-slate-900" htmlFor="client-message">
              Client request
            </label>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((sample) => (
                <button
                  className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100"
                  key={sample.id}
                  onClick={() => {
                    setMessage(sample.text);
                    setError("");
                  }}
                  type="button"
                >
                  {sample.title}
                </button>
              ))}
            </div>
          </div>

          <textarea
            className="min-h-40 w-full resize-y rounded-lg border border-slate-300 p-3 text-sm leading-relaxed outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:text-base"
            id="client-message"
            maxLength={MAX_LENGTH}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Paste an English or Hinglish client message here..."
            value={message}
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 sm:text-sm">
            <span>
              {message.length} / {MAX_LENGTH} characters
            </span>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                checked={maskPii}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                onChange={(event) => setMaskPii(event.target.checked)}
                type="checkbox"
              />
              Mask emails &amp; phone numbers before sending to AI
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
              disabled={!message.trim() || isLoading}
              type="submit"
            >
              {isLoading ? "Analyzing request..." : "Create brief"}
            </button>
            {(message || items.length > 0) && (
              <button
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={handleClear}
                type="button"
              >
                Clear
              </button>
            )}
            {isLoading && (
              <span className="text-sm text-slate-600" role="status">
                Checking wording, quotes, negations, and missing details...
              </span>
            )}
          </div>
        </form>

        {maskSummary && (
          <p className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            {maskSummary}
          </p>
        )}

        {error && (
          <p
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            role="alert"
          >
            <strong>Error:</strong> {error}
          </p>
        )}

        {notice && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </p>
        )}

        {items.length === 0 && !isLoading && !error && (
          <section className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
            <h2 className="text-base font-semibold text-slate-800">
              No brief generated yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Paste a client message above or choose one of the three sample
              requests to see requirement cards, guard checks, missed-text
              coverage, deliverables, questions, and Copy Brief.
            </p>
          </section>
        )}

        {items.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    mode === "ai"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  {mode === "ai"
                    ? "Verified AI (Gemini)"
                    : "Fallback (rule-based)"}
                </span>
                <span className="text-slate-600">
                  <strong>{counts.confirmed}</strong> confirmed ·{" "}
                  <strong>{counts.unclear}</strong> unclear ·{" "}
                  <strong>{counts.missing}</strong> missing ·{" "}
                  <strong>{counts.excluded}</strong> excluded
                  {coverage.length > 0 && (
                    <>
                      {" "}
                      · <strong>{missedSegments.length}</strong> missed
                    </>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs font-medium">
                {(
                  [
                    ["all", `All (${items.length})`],
                    ["confirmed", `Confirmed (${counts.confirmed})`],
                    ["unclear", `Unclear (${counts.unclear})`],
                    ["missing", `Missing (${counts.missing})`],
                    ["excluded", `Excluded (${counts.excluded})`],
                  ] as const
                ).map(([key, text]) => (
                  <button
                    className={`rounded-full border px-3 py-1 transition-colors ${
                      filter === key
                        ? "border-blue-700 bg-blue-700 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                    key={key}
                    onClick={() => setFilter(key)}
                    type="button"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <section
                aria-labelledby="results-heading"
                className="space-y-4 lg:col-span-7"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-xl font-bold text-slate-900" id="results-heading">
                    Brief requirements
                  </h2>
                  <span className="text-xs text-slate-500">
                    Click &ldquo;Edit&rdquo; to fix any label or wording
                  </span>
                </div>

                {visibleItems.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
                    No requirements match the selected filter.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {visibleItems.map((item) => (
                      <RequirementCard
                        isActive={activeItemId === item.id}
                        item={item}
                        key={item.id}
                        onSave={handleSaveItem}
                        onSelectQuote={handleSelectQuote}
                      />
                    ))}
                  </ul>
                )}
              </section>

              <aside className="space-y-5 lg:col-span-5">
                {submittedMessage && (
                  <SourceCoveragePanel
                    activeItemId={activeItemId}
                    activeQuote={activeQuote}
                    items={items}
                    onSelectSegment={handleSelectSegment}
                    originalMessage={submittedMessage}
                    segments={coverage}
                  />
                )}
                <BriefSummaryPanel
                  checkedIds={checkedDeliverableIds}
                  items={items}
                  missedSegments={missedSegments}
                  mode={mode}
                  onToggleDeliverable={handleToggleDeliverable}
                />
              </aside>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
