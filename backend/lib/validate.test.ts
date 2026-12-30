import { expect, test } from "vitest";
import { checkMessage, MAX_LENGTH, aiOutputSchema } from "./validate";

test("validates empty and oversized messages", () => {
  expect(checkMessage(" ").ok).toBe(false);
  expect(checkMessage("a".repeat(MAX_LENGTH + 1)).ok).toBe(false);
  expect(checkMessage("Need a landing page").ok).toBe(true);
});

test("recovers invalid AI field values safely", () => {
  const result = aiOutputSchema.parse({
    items: [{
      category: "unknown",
      detail: "Blog",
      label: "maybe",
      quote: "blog",
      question: null,
      priority: 99,
    }],
  });
  expect(result.items[0]).toMatchObject({
    category: "other",
    detail: "Blog",
    label: "unclear",
    priority: 2,
  });
});
