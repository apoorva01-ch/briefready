import { expect, test } from "vitest";
import { applyNegationAndMaybeGuard } from "./guard";
import type { Item } from "./types";

function makeItem(overrides: Partial<Item>): Item {
  return {
    id: "ai-1",
    category: "features",
    detail: "Feature",
    label: "confirmed",
    quote: null,
    question: null,
    priority: 1,
    ...overrides,
  };
}

test("downgrades maybe and excluded wording", () => {
  const message = "Maybe we need login. Do not include payment functionality.";
  const [tentative, negated] = applyNegationAndMaybeGuard(
    [
      makeItem({ id: "ai-1", detail: "Login", quote: "Maybe we need login" }),
      makeItem({
        id: "ai-2",
        detail: "Payment",
        quote: "Do not include payment functionality",
      }),
    ],
    message
  );
  expect(tentative.label).toBe("unclear");
  expect(negated.label).toBe("excluded");
});

test("keeps confirmed clause separate from negated clause", () => {
  const message = "We need a contact form and no login.";
  const [form, login] = applyNegationAndMaybeGuard(
    [
      makeItem({ id: "ai-1", detail: "Contact form", quote: "contact form" }),
      makeItem({ id: "ai-2", detail: "Login", quote: "no login" }),
    ],
    message
  );
  expect(form.label).toBe("confirmed");
  expect(login.label).toBe("excluded");
});

test("guards Hinglish tentative and exclusion phrases", () => {
  const message =
    "Shayad blog baad mein add karenge. Payment gateway nahi chahiye.";
  const [blog, payment] = applyNegationAndMaybeGuard(
    [
      makeItem({ id: "ai-1", detail: "Blog", quote: "Shayad blog" }),
      makeItem({
        id: "ai-2",
        detail: "Payment",
        quote: "Payment gateway nahi chahiye",
      }),
    ],
    message
  );
  expect(blog.label).toBe("unclear");
  expect(payment.label).toBe("excluded");
});

test("keeps Hinglish undecided budget unclear", () => {
  const message = "Budget abhi decide nahi hua.";
  const [budget] = applyNegationAndMaybeGuard(
    [
      makeItem({
        category: "budget",
        detail: "Budget",
        label: "excluded",
        quote: "budget abhi decide nahi hua.",
      }),
    ],
    message
  );
  expect(budget.label).toBe("unclear");
});
