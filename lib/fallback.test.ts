import { expect, test } from "vitest";
import { fallbackAnalyze } from "./fallback";

test("flags vague words case-insensitively and preserves exact matched quote", () => {
  const items = fallbackAnalyze("We need a MODERN site, launched ASAP.");
  expect(items.map((item) => item.quote)).toEqual(["MODERN", "ASAP"]);
  expect(items.every((item) => item.label === "unclear")).toBe(true);
  expect(items.every((item) => Boolean(item.question))).toBe(true);
});

test("assigns deadline category and priority 1 for quickly, soon, and asap", () => {
  const items = fallbackAnalyze("Ship quickly, launch soon, deliver asap.");
  expect(items.map((item) => item.quote)).toEqual(["quickly", "soon", "asap"]);
  expect(items.every((item) => item.category === "deadline")).toBe(true);
  expect(items.every((item) => item.priority === 1)).toBe(true);
});

test("assigns other category and priority 2 for non-deadline flagged words", () => {
  const items = fallbackAnalyze("modern simple maybe later nice good");
  expect(items).toHaveLength(6);
  expect(items.every((item) => item.category === "other")).toBe(true);
  expect(items.every((item) => item.priority === 2)).toBe(true);
});

test("matches whole words only", () => {
  const items = fallbackAnalyze("We will modernize and simplify sooner with goodness and nicely later.");
  expect(items.map((item) => item.quote)).toEqual(["later"]);
});

test("returns unique ids and deduplicates repeated occurrences", () => {
  const items = fallbackAnalyze("Maybe add a blog, maybe a store, and Soon or soon.");
  expect(items.map((item) => item.quote)).toEqual(["Maybe", "Soon"]);
  const ids = items.map((item) => item.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test("returns an empty array when no flagged words are present", () => {
  expect(fallbackAnalyze("Build a 5-page portfolio site by May 10 for $3,000.")).toEqual([]);
});
