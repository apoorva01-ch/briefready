"use client";

import { useState, type ReactNode } from "react";
import {
  deriveSegmentStatus,
  type CoverageStatus,
  type Item,
  type TextSegment,
} from "../utils/analyze";

const SEGMENT_STYLES: Record<
  CoverageStatus,
  { box: string; pill: string; label: string }
> = {
  confirmed: {
    box: "border-emerald-200 bg-emerald-50/60",
    pill: "bg-emerald-100 text-emerald-800",
    label: "Matched",
  },
  attention: {
    box: "border-amber-200 bg-amber-50/70",
    pill: "bg-amber-100 text-amber-900",
    label: "Needs attention",
  },
  excluded: {
    box: "border-rose-200 bg-rose-50/60",
    pill: "bg-rose-100 text-rose-800",
    label: "Excluded",
  },
  missed: {
    box: "border-dashed border-slate-400 bg-slate-100",
    pill: "bg-slate-200 text-slate-800",
    label: "Missed text",
  },
};

function renderHighlightedText(text: string, quote: string | null): ReactNode {
  if (!quote) return text;

  const lowerText = text.toLowerCase();
  const lowerQuote = quote.trim().toLowerCase();
  const index = lowerText.indexOf(lowerQuote);

  if (index === -1 || lowerQuote.length === 0) return text;

  const before = text.slice(0, index);
  const match = text.slice(index, index + quote.trim().length);
  const after = text.slice(index + quote.trim().length);

  return (
    <>
      {before}
      <mark className="rounded bg-yellow-200 px-0.5 text-slate-900">{match}</mark>
      {after}
    </>
  );
}

interface SourceCoveragePanelProps {
  originalMessage: string;
  segments: TextSegment[];
  items: Item[];
  activeItemId: string | null;
  activeQuote: string | null;
  onSelectSegment: (segment: TextSegment) => void;
}

export function SourceCoveragePanel({
  originalMessage,
  segments,
  items,
  activeItemId,
  activeQuote,
  onSelectSegment,
}: SourceCoveragePanelProps) {
  const [viewMode, setViewMode] = useState<"coverage" | "highlight">("coverage");

  const itemsById = new Map(items.map((item) => [item.id, item]));
  const computedSegments = segments.map((segment) => ({
    segment,
    status: deriveSegmentStatus(segment, itemsById),
  }));
  const missedCount = computedSegments.filter(
    (entry) => entry.status === "missed"
  ).length;

  const effectiveMode = activeQuote && viewMode === "highlight" ? "highlight" : viewMode;

  return (
    <section
      aria-labelledby="source-view-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900" id="source-view-heading">
            Original message &amp; missed-text view
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {missedCount > 0
              ? `${missedCount} sentence${missedCount === 1 ? "" : "s"} had no linked requirement — check carefully.`
              : "Every sentence is linked to at least one requirement."}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
          <button
            className={`rounded-md px-2.5 py-1 ${
              effectiveMode === "coverage"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
            onClick={() => setViewMode("coverage")}
            type="button"
          >
            Sentence view
          </button>
          <button
            className={`rounded-md px-2.5 py-1 ${
              effectiveMode === "highlight"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
            onClick={() => setViewMode("highlight")}
            type="button"
          >
            Full text
          </button>
        </div>
      </div>

      {effectiveMode === "highlight" || computedSegments.length === 0 ? (
        <div className="mt-4 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800">
          {renderHighlightedText(originalMessage, activeQuote)}
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {computedSegments.map(({ segment, status }) => {
            const style = SEGMENT_STYLES[status];
            const isLinkedToActive =
              activeItemId !== null && segment.itemIds.includes(activeItemId);

            return (
              <li key={segment.id}>
                <button
                  className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${style.box} ${
                    isLinkedToActive ? "ring-2 ring-blue-400" : ""
                  }`}
                  onClick={() => onSelectSegment(segment)}
                  type="button"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.pill}`}
                    >
                      {style.label}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {segment.itemIds.length > 0
                        ? `${segment.itemIds.length} linked item${segment.itemIds.length === 1 ? "" : "s"}`
                        : "Unmatched — review manually"}
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-800">
                    {renderHighlightedText(
                      segment.text,
                      isLinkedToActive ? activeQuote : null
                    )}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
