import { expect, test } from "vitest";
import { buildCoverage, splitIntoSentences } from "./coverage";
import type { Item } from "./types";

test("splits English and Hinglish messages into clean sentences", () => {
  const message = "We need 3 pages. Maybe a blog?\nPayment nahi chahiye.";
  expect(splitIntoSentences(message)).toEqual([
    "We need 3 pages.",
    "Maybe a blog?",
    "Payment nahi chahiye.",
  ]);
});

test("classifies confirmed, attention, excluded, and missed sentences accurately", () => {
  const message =
    "We need a contact form. Maybe add a blog later. Do not include login. Also match our office hours in the footer.";
  const items: Item[] = [
    {
      id: "ai-1",
      category: "features",
      detail: "Contact form",
      label: "confirmed",
      quote: "contact form",
      question: null,
      priority: 1,
    },
    {
      id: "ai-2",
      category: "features",
      detail: "Blog",
      label: "unclear",
      quote: "Maybe add a blog later",
      question: "Include blog now?",
      priority: 2,
    },
    {
      id: "ai-3",
      category: "features",
      detail: "Login",
      label: "excluded",
      quote: "Do not include login",
      question: null,
      priority: 1,
    },
  ];

  const { segments, missedCount } = buildCoverage(message, items);

  expect(missedCount).toBe(1);
  expect(segments.map((segment) => segment.status)).toEqual([
    "confirmed",
    "attention",
    "excluded",
    "missed",
  ]);
  expect(segments[3].text).toBe("Also match our office hours in the footer.");
  expect(segments[3].itemIds).toEqual([]);
});

test("ignores missing items with null quotes when computing missed text", () => {
  const message = "Need a landing page. Keep the tone friendly.";
  const items: Item[] = [
    {
      id: "ai-1",
      category: "pages",
      detail: "Landing page",
      label: "confirmed",
      quote: "landing   page",
      question: null,
      priority: 1,
    },
    {
      id: "missing-budget",
      category: "budget",
      detail: "Budget",
      label: "missing",
      quote: null,
      question: "What is your budget?",
      priority: 2,
    },
  ];

  const { segments, missedCount } = buildCoverage(message, items);
  expect(missedCount).toBe(1);
  expect(segments[0].status).toBe("confirmed");
  expect(segments[1].status).toBe("missed");
});
