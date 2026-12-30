"use client";
import { useState, type FormEvent } from "react";
import type { Category, Item, Label } from "../utils/analyze";
import { StatusBadge } from "./StatusBadge";

const CATEGORIES: Category[] = ["pages","features","content","deadline","budget","done","other"];
const LABELS: Label[] = ["confirmed","unclear","missing","excluded"];

export function RequirementCard({ item, isActive, onSelectQuote, onSave }: { item: Item; isActive: boolean; onSelectQuote: (item: Item) => void; onSave: (item: Item) => void }) {
  const [editing, setEditing] = useState(false);
  const [detail, setDetail] = useState(item.detail);
  const [label, setLabel] = useState(item.label);
  const [category, setCategory] = useState(item.category);
  const [question, setQuestion] = useState(item.question ?? "");

  function save(event: FormEvent) {
    event.preventDefault();
    if (!detail.trim()) return;
    onSave({ ...item, detail: detail.trim(), label, category, question: question.trim() || null, edited: true });
    setEditing(false);
  }
  return (
    <li className={`rounded-xl border bg-white p-4 shadow-sm ${isActive ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"}`}>
      {editing ? (
        <form className="space-y-3" onSubmit={save}>
          <label className="block text-sm font-semibold">Requirement detail<input className="mt-1 w-full rounded border border-slate-300 p-2" required value={detail} onChange={(event) => setDetail(event.target.value)} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">Status<select className="mt-1 w-full rounded border border-slate-300 p-2" value={label} onChange={(event) => setLabel(event.target.value as Label)}>{LABELS.map((option) => <option key={option}>{option}</option>)}</select></label>
            <label className="text-sm font-semibold">Category<select className="mt-1 w-full rounded border border-slate-300 p-2" value={category} onChange={(event) => setCategory(event.target.value as Category)}>{CATEGORIES.map((option) => <option key={option}>{option}</option>)}</select></label>
          </div>
          <label className="block text-sm font-semibold">Client question<input className="mt-1 w-full rounded border border-slate-300 p-2" value={question} onChange={(event) => setQuestion(event.target.value)} /></label>
          <div className="flex gap-2"><button className="rounded bg-blue-700 px-3 py-2 text-sm font-semibold text-white" type="submit">Save changes</button><button className="rounded border px-3 py-2 text-sm" type="button" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3"><div><h3 className={`font-semibold ${item.label === "excluded" ? "line-through" : ""}`}>{item.detail}</h3><p className="mt-1 text-xs capitalize text-slate-500">{item.category} · Priority {item.priority}{item.edited ? " · Edited by user" : ""}</p></div><div className="flex gap-2"><StatusBadge label={item.label} /><button className="rounded border px-2 py-1 text-xs" type="button" onClick={() => setEditing(true)}>Edit</button></div></div>
          {item.quote && <button className="mt-3 w-full rounded border-l-2 border-blue-400 bg-slate-50 p-2 text-left text-sm italic" type="button" onClick={() => onSelectQuote(item)}>“{item.quote}” <span className="text-xs not-italic text-blue-700">Highlight source</span></button>}
          {item.guardNote && <p className="mt-2 rounded bg-amber-50 p-2 text-xs"><strong>Guard check:</strong> {item.guardNote}</p>}
          {item.question && <p className="mt-3 text-sm"><strong>Question:</strong> {item.question}</p>}
        </>
      )}
    </li>
  );
}
