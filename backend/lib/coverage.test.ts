import { expect, test } from "vitest";
import { buildCoverage } from "./coverage";
import type { Item } from "./types";

test("shows confirmed, attention, excluded, and missed sentences", () => {
  const message =
    "We need a contact form. Maybe add a blog. Do not include login. Office hours are not mentioned elsewhere.";
  const items: Item[] = [
    { id: "a", category: "features", detail: "Form", label: "confirmed", quote: "contact form", question: null, priority: 1 },
    { id: "b", category: "features", detail: "Blog", label: "unclear", quote: "Maybe add a blog", question: "Include it?", priority: 2 },
    { id: "c", category: "features", detail: "Login", label: "excluded", quote: "Do not include login", question: null, priority: 1 },
  ];
  const coverage = buildCoverage(message, items);
  expect(coverage.segments.map((segment) => segment.status)).toEqual([
    "confirmed",
    "attention",
    "excluded",
    "missed",
  ]);
});
