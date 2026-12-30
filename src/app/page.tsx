"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BriefSummaryPanel } from "../components/BriefSummaryPanel";
import { RequirementCard } from "../components/RequirementCard";
import { SourceCoveragePanel } from "../components/SourceCoveragePanel";
import {
  analyzeMessage,
  checkBackendHealth,
  isDeliverableItem,
  maskSensitiveData,
  type Category,
  type Item,
  type Label,
} from "../utils/analyze";

const MAX_LENGTH = 4000;

const CATEGORIES: Category[] = [
  "pages",
  "features",
  "content",
  "deadline",
  "budget",
  "done",
  "other",
];

const LABELS: Label[] = ["confirmed", "unclear", "missing", "excluded"];

const SAMPLES = [
  {
    id: "english",
    title: "English sample",
    text: "We need a modern 5-page marketing site with a contact form and gallery. Maybe add a blog later. Do not include payment functionality. Our team will share the copy and images. Also please keep the footer clean with our office hours.",
  },
  {
    id: "guard",
    title: "Maybe & excluded",
    text: "We need a home page and services page with a quote request form. Maybe we need login. Do not include payment functionality. We are not sure about the launch deadline yet.",
  },
] as const;

type FilterOption = "all" | Label;

function createUserItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `user-${crypto.randomUUID()}`;
  }
  return `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Home() {
  const [message, setMessage] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [mode, setMode] = useState<"ai" | "fallback">("ai");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [maskSummary, setMaskSummary] = useState("");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [checkedDeliverableIds, setCheckedDeliverableIds] = useState<Set<string>>(
    () => new Set()
  );
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newDetail, setNewDetail] = useState("");
  const [newCategory, setNewCategory] = useState<Category>("features");
  const [newLabel, setNewLabel] = useState<Label>("confirmed");
  const [newPriority, setNewPriority] = useState<1 | 2 | 3>(1);
  const [newQuestion, setNewQuestion] = useState("");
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
    setIsAddingItem(false);

    if (!message.trim()) {
      setError("Please paste a client request before creating a brief.");
      return;
    }

    setIsLoading(true);

    const masked = maskSensitiveData(message);
    const textToSend = masked.maskedText;
    if (masked.emailsMasked > 0 || masked.phonesMasked > 0) {
      setMaskSummary(
        `Privacy check masked ${masked.emailsMasked} email${masked.emailsMasked === 1 ? "" : "s"} and ${masked.phonesMasked} phone number${masked.phonesMasked === 1 ? "" : "s"} before sending.`
      );
    }

    try {
      const result = await analyzeMessage(textToSend);
      setItems(result.items);
      setMode(result.mode);
      setNotice(result.notice || "");
      setSubmittedMessage(textToSend.trim());
      setCheckedDeliverableIds(new Set());
      setBackendStatus(
        result.mode === "ai" ? "online-ai" : "online-fallback"
      );
    } catch (requestError) {
      setItems([]);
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
    if (!isDeliverableItem(updated)) {
      setCheckedDeliverableIds((current) => {
        const next = new Set(current);
        next.delete(updated.id);
        return next;
      });
    }
  }

  function handleDeleteItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    setCheckedDeliverableIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    if (activeItemId === id) {
      setActiveItemId(null);
      setActiveQuote(null);
    }
  }

  function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanDetail = newDetail.trim();
    if (!cleanDetail) return;

    const cleanQuestion = newQuestion.trim();
    const created: Item = {
      id: createUserItemId(),
      category: newCategory,
      detail: cleanDetail,
      label: newLabel,
      quote: null,
      question: cleanQuestion ? cleanQuestion : null,
      priority: newPriority,
      edited: true,
    };

    setItems((current) => [...current, created]);
    if (filter !== "all" && filter !== created.label) {
      setFilter("all");
    }

    setNewDetail("");
    setNewCategory("features");
    setNewLabel("confirmed");
    setNewPriority(1);
    setNewQuestion("");
    setIsAddingItem(false);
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

  function handleClear() {
    setMessage("");
    setSubmittedMessage("");
    setItems([]);
    setNotice("");
    setError("");
    setMaskSummary("");
    setActiveItemId(null);
    setActiveQuote(null);
    setFilter("all");
    setCheckedDeliverableIds(new Set());
    setIsAddingItem(false);
    setNewDetail("");
    setNewQuestion("");
  }

  const counts = {
    confirmed: items.filter((item) => item.label === "confirmed").length,
    unclear: items.filter((item) => item.label === "unclear").length,
    missing: items.filter((item) => item.label === "missing").length,
    excluded: items.filter((item) => item.label === "excluded").length,
  };

  const visibleItems =
    filter === "all" ? items : items.filter((item) => item.label === filter);

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-6xl min-w-0">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
              BriefReady
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              Turn a client request into a clear brief
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Paste a client request. BriefReady extracts requirements, verifies
              quotes against the original message, highlights unclear or missing
              details, and builds an editable brief.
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
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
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
            onChange={(event) => {
              setMessage(event.target.value);
              if (error) setError("");
            }}
            placeholder="Paste a client message here..."
            value={message}
          />

          <div className="mt-2.5 flex flex-col gap-1.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
            <span className="shrink-0">
              {message.length} / {MAX_LENGTH} characters
            </span>
            <p className="break-words text-slate-600 sm:text-right">
              Phone numbers and emails are hidden before your text is sent to
              Google&apos;s Gemini AI. Remove names and other private details
              yourself.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
              disabled={isLoading}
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
                Checking wording, quotes, and missing details...
              </span>
            )}
          </div>
        </form>

        {maskSummary && (
          <p className="mt-4 break-words rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            {maskSummary}
          </p>
        )}

        {error && (
          <p
            className="mt-4 break-words rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            role="alert"
          >
            <strong>Error:</strong> {error}
          </p>
        )}

        {notice && (
          <p className="mt-4 break-words rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </p>
        )}

        {items.length === 0 && !submittedMessage && !isLoading && !error && (
          <section className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
            <h2 className="text-base font-semibold text-slate-800">
              No brief generated yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Paste a client message above or choose a sample request to see
              requirement cards, deliverables, questions, and Copy brief.
            </p>
          </section>
        )}

        {(items.length > 0 || submittedMessage) && (
          <div className="mt-8 min-w-0 space-y-6">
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

            <div className="grid min-w-0 gap-6 lg:grid-cols-12">
              <section
                aria-labelledby="results-heading"
                className="min-w-0 space-y-4 lg:col-span-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900" id="results-heading">
                      Brief requirements
                    </h2>
                    <span className="text-xs text-slate-500">
                      Edit, add, or delete any requirement
                    </span>
                  </div>
                  <button
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                    onClick={() => setIsAddingItem((current) => !current)}
                    type="button"
                  >
                    {isAddingItem ? "Close form" : "Add item"}
                  </button>
                </div>

                {isAddingItem && (
                  <form
                    className="space-y-3 rounded-xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5"
                    onSubmit={handleAddItem}
                  >
                    <div>
                      <label
                        className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                        htmlFor="new-item-detail"
                      >
                        Requirement detail
                      </label>
                      <input
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        id="new-item-detail"
                        onChange={(event) => setNewDetail(event.target.value)}
                        placeholder="e.g. Pricing page"
                        required
                        type="text"
                        value={newDetail}
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                          htmlFor="new-item-label"
                        >
                          Status
                        </label>
                        <select
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          id="new-item-label"
                          onChange={(event) =>
                            setNewLabel(event.target.value as Label)
                          }
                          value={newLabel}
                        >
                          {LABELS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                          htmlFor="new-item-category"
                        >
                          Category
                        </label>
                        <select
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          id="new-item-category"
                          onChange={(event) =>
                            setNewCategory(event.target.value as Category)
                          }
                          value={newCategory}
                        >
                          {CATEGORIES.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                          htmlFor="new-item-priority"
                        >
                          Priority
                        </label>
                        <select
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                          id="new-item-priority"
                          onChange={(event) =>
                            setNewPriority(Number(event.target.value) as 1 | 2 | 3)
                          }
                          value={newPriority}
                        >
                          <option value={1}>1 (scope/deadline)</option>
                          <option value={2}>2</option>
                          <option value={3}>3</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                        htmlFor="new-item-question"
                      >
                        Client question (optional)
                      </label>
                      <input
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        id="new-item-question"
                        onChange={(event) => setNewQuestion(event.target.value)}
                        placeholder="Ask the client to clarify..."
                        type="text"
                        value={newQuestion}
                      />
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
                        type="submit"
                      >
                        Add to brief
                      </button>
                      <button
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        onClick={() => setIsAddingItem(false)}
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {visibleItems.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
                    {items.length === 0
                      ? "No requirements left. Click \"Add item\" to add one."
                      : "No requirements match the selected filter."}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {visibleItems.map((item) => (
                      <RequirementCard
                        isActive={activeItemId === item.id}
                        item={item}
                        key={item.id}
                        onDelete={handleDeleteItem}
                        onSave={handleSaveItem}
                        onSelectQuote={handleSelectQuote}
                      />
                    ))}
                  </ul>
                )}
              </section>

              <aside className="min-w-0 space-y-5 lg:col-span-5">
                {submittedMessage && (
                  <SourceCoveragePanel
                    activeQuote={activeQuote}
                    originalMessage={submittedMessage}
                  />
                )}
                <BriefSummaryPanel
                  checkedIds={checkedDeliverableIds}
                  items={items}
                  mode={mode}
                  onToggleDeliverable={handleToggleDeliverable}
                  originalRequest={submittedMessage}
                />
              </aside>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
