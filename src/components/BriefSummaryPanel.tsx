"use client";

import { useState } from "react";
import {
  formatBriefText,
  isDeliverableItem,
  type Item,
} from "../utils/analyze";

interface BriefSummaryPanelProps {
  originalRequest: string;
  items: Item[];
  mode: "ai" | "fallback";
  checkedIds: Set<string>;
  onToggleDeliverable: (id: string) => void;
}

export function BriefSummaryPanel({
  originalRequest,
  items,
  mode,
  checkedIds,
  onToggleDeliverable,
}: BriefSummaryPanelProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const [showPreview, setShowPreview] = useState(false);

  const deliverableItems = items.filter(isDeliverableItem);
  const questions = items
    .filter(
      (item) =>
        (item.label === "unclear" || item.label === "missing") &&
        item.question &&
        item.question.trim().length > 0
    )
    .sort((a, b) => a.priority - b.priority);

  const checkedCount = deliverableItems.filter((item) =>
    checkedIds.has(item.id)
  ).length;

  const briefText = formatBriefText(
    originalRequest,
    items,
    checkedIds,
    mode
  );

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(briefText);
      } else {
        const helper = document.createElement("textarea");
        helper.value = briefText;
        helper.setAttribute("readonly", "true");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2500);
    } catch {
      setCopyStatus("error");
      setTimeout(() => setCopyStatus("idle"), 3000);
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <section
        aria-labelledby="deliverables-heading"
        className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900" id="deliverables-heading">
            Deliverables checklist
          </h2>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            {checkedCount} / {deliverableItems.length}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Only confirmed pages, features, and content items appear here. Edit,
          add, or delete cards to update this list.
        </p>

        {deliverableItems.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-600">
            No confirmed deliverables yet. Confirm a pages, features, or content
            item to add it here.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {deliverableItems.map((item) => {
              const checked = checkedIds.has(item.id);
              return (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 text-sm hover:bg-slate-50">
                    <input
                      checked={checked}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                      onChange={() => onToggleDeliverable(item.id)}
                      type="checkbox"
                    />
                    <span className="min-w-0 flex-1 break-words">
                      <span
                        className={`block font-medium ${
                          checked
                            ? "text-slate-500 line-through"
                            : "text-slate-900"
                        }`}
                      >
                        {item.detail}
                      </span>
                      <span className="text-xs capitalize text-slate-500">
                        {item.category}
                        {item.edited ? " • Edited by user" : ""}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="questions-heading"
        className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900" id="questions-heading">
          Client questions
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Ranked with scope and deadline questions first.
        </p>

        {questions.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-600">
            No open clarification questions right now.
          </p>
        ) : (
          <ol className="mt-3 space-y-2.5">
            {questions.map((item, index) => (
              <li
                className="min-w-0 break-words rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-800"
                key={item.id}
              >
                <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    Q{index + 1}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      item.priority === 1
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    P{item.priority}
                  </span>
                  <span className="capitalize text-slate-500">
                    {item.category}
                  </span>
                </div>
                <p className="break-words">{item.question}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section
        aria-labelledby="copy-heading"
        className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900" id="copy-heading">
          Export brief
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Copies the original masked request, deliverables, exclusions,
          unclear/missing items, and ranked questions.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="flex-1 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            onClick={handleCopy}
            type="button"
          >
            {copyStatus === "copied"
              ? "Copied"
              : copyStatus === "error"
                ? "Copy failed — use preview"
                : "Copy brief"}
          </button>
          <button
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => setShowPreview((current) => !current)}
            type="button"
          >
            {showPreview ? "Hide preview" : "Preview"}
          </button>
        </div>

        {showPreview && (
          <textarea
            aria-label="Generated project brief preview"
            className="mt-3 h-56 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800"
            readOnly
            value={briefText}
          />
        )}
      </section>
    </div>
  );
}
