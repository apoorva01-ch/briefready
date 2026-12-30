import { expect, test } from "vitest";
import { fallbackAnalyze } from "./fallback";

test("flags English vague, tentative, and exclusion wording", () => {
  const items = fallbackAnalyze(
    "Maybe add a blog soon. Do not include payment functionality."
  );
  expect(items.some((item) => item.label === "unclear" && item.quote === "Maybe")).toBe(true);
  expect(items.some((item) => item.label === "excluded" && item.quote?.includes("payment"))).toBe(true);
});

test("supports Hinglish tentative and exclusion wording", () => {
  const items = fallbackAnalyze(
    "Shayad blog baad mein add karein. Payment nahi chahiye aur login mat daalna."
  );
  expect(items.some((item) => item.label === "unclear")).toBe(true);
  expect(items.some((item) => item.label === "excluded")).toBe(true);
});
