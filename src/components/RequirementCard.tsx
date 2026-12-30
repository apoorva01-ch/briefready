"use client";

import { useState, type FormEvent } from "react";
import type { Category, Item, Label } from "../utils/analyze";
import { StatusBadge } from "./StatusBadge";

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

interface RequirementCardProps {
  item: Item;
  isActive: boolean;
  onSelectQuote: (item: Item) => void;
  onSave: (updated: Item) => void;
  onDelete: (id: string) => void;
}

export function RequirementCard({
  item,
  isActive,
  onSelectQuote,
  onSave,
  onDelete,
}: RequirementCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [detail, setDetail] = useState(item.detail);
  const [label, setLabel] = useState<Label>(item.label);
  const [category, setCategory] = useState<Category>(item.category);
  const [question, setQuestion] = useState(item.question ?? "");

  function startEditing() {
    setDetail(item.detail);
    setLabel(item.label);
    setCategory(item.category);
    setQuestion(item.question ?? "");
    setIsEditing(true);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanDetail = detail.trim();
    if (!cleanDetail) return;

    const cleanQuestion = question.trim();
    onSave({
      ...item,
      detail: cleanDetail,
      label,
      category,
      question: cleanQuestion ? cleanQuestion : null,
      edited: true,
    });
    setIsEditing(false);
  }

  return (
    <li
      className={`min-w-0 rounded-xl border bg-white p-4 shadow-sm transition-colors sm:p-5 ${
        isActive
          ? "border-blue-500 ring-2 ring-blue-100"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      {isEditing ? (
        <form className="space-y-3" onSubmit={handleSave}>
          <div>
            <label
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              htmlFor={`detail-${item.id}`}
            >
              Requirement detail
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              id={`detail-${item.id}`}
              onChange={(event) => setDetail(event.target.value)}
              required
              type="text"
              value={detail}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                htmlFor={`label-${item.id}`}
              >
                Status
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                id={`label-${item.id}`}
                onChange={(event) => setLabel(event.target.value as Label)}
                value={label}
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
                htmlFor={`category-${item.id}`}
              >
                Category
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                id={`category-${item.id}`}
                onChange={(event) => setCategory(event.target.value as Category)}
                value={category}
              >
                {CATEGORIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              htmlFor={`question-${item.id}`}
            >
              Client question (optional)
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              id={`question-${item.id}`}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask the client to clarify..."
              type="text"
              value={question}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
              type="submit"
            >
              Save changes
            </button>
            <button
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setIsEditing(false)}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3
                className={`break-words font-semibold text-slate-900 ${
                  item.label === "excluded" ? "line-through decoration-rose-400" : ""
                }`}
              >
                {item.detail}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="capitalize">{item.category}</span>
                <span>•</span>
                <span>Priority {item.priority}</span>
                {item.edited && (
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">
                    Edited by user
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={item.label} />
              <button
                aria-label={`Edit ${item.detail}`}
                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                onClick={startEditing}
                type="button"
              >
                Edit
              </button>
              <button
                aria-label={`Delete ${item.detail}`}
                className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                onClick={() => onDelete(item.id)}
                type="button"
              >
                Delete
              </button>
            </div>
          </div>

          {item.quote && (
            <button
              className="mt-3 block w-full whitespace-normal break-words rounded-r-md border-l-2 border-blue-400 bg-slate-50 px-3 py-2 text-left text-sm italic text-slate-700 hover:bg-blue-50"
              onClick={() => onSelectQuote(item)}
              title="Click to highlight this quote in the original request"
              type="button"
            >
              “{item.quote}”
              <span className="ml-2 not-italic text-xs font-medium text-blue-700">
                Highlight source
              </span>
            </button>
          )}

          {item.guardNote && (
            <p className="mt-2.5 break-words rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs text-amber-900">
              <strong>Note:</strong> {item.guardNote}
            </p>
          )}

          {item.question && (
            <p className="mt-3 break-words text-sm text-slate-800">
              <strong>Question:</strong> {item.question}
            </p>
          )}
        </>
      )}
    </li>
  );
}
