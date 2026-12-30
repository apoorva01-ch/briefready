import { beforeEach, expect, test } from "vitest";
import {
  aiOutputSchema,
  checkMessage,
  MAX_LENGTH,
  rateLimited,
  resetRateLimits,
} from "./validate";

beforeEach(() => {
  resetRateLimits();
});

test("checkMessage rejects invalid, empty, and oversized messages", () => {
  expect(checkMessage(null).ok).toBe(false);
  expect(checkMessage("   \n  ").ok).toBe(false);
  expect(checkMessage("a".repeat(MAX_LENGTH + 1)).ok).toBe(false);
});

test("checkMessage trims and accepts valid messages at MAX_LENGTH", () => {
  const result = checkMessage("  Need a contact page.  ");
  expect(result).toEqual({ ok: true, message: "Need a contact page." });
  expect(checkMessage("a".repeat(MAX_LENGTH)).ok).toBe(true);
});

test("rateLimited blocks requests above the limit within the window", () => {
  for (let i = 0; i < 3; i++) {
    expect(rateLimited("127.0.0.1", 3, 60_000)).toBe(false);
  }
  expect(rateLimited("127.0.0.1", 3, 60_000)).toBe(true);
  expect(rateLimited("10.0.0.2", 3, 60_000)).toBe(false);
});

test("aiOutputSchema recovers safely from unexpected field values", () => {
  const parsed = aiOutputSchema.parse({
    items: [
      {
        category: "unknown-category",
        detail: "Blog",
        label: "guessed-label",
        quote: "blog",
        question: null,
        priority: 99,
      },
    ],
  });

  expect(parsed.items[0]).toEqual({
    category: "other",
    detail: "Blog",
    label: "unclear",
    quote: "blog",
    question: null,
    priority: 2,
  });
});
