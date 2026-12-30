"use client";

import type { ReactNode } from "react";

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
  activeQuote: string | null;
}

export function SourceCoveragePanel({
  originalMessage,
  activeQuote,
}: SourceCoveragePanelProps) {
  return (
    <section
      aria-labelledby="source-view-heading"
      className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-lg font-bold text-slate-900" id="source-view-heading">
        Original request
      </h2>
      <div className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800">
        {renderHighlightedText(originalMessage, activeQuote)}
      </div>
    </section>
  );
}
