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

test("downgrades tentative 'maybe' requirement from confirmed to unclear", () => {
  const message = "Maybe we need login.";
  const [result] = applyNegationAndMaybeGuard(
    [makeItem({ detail: "User login", quote: "we need login" })],
    message
  );

  expect(result.label).toBe("unclear");
  expect(result.question).toBeTruthy();
  expect(result.guardNote?.toLowerCase()).toContain("maybe");
});

test("changes explicit English negation from confirmed to excluded", () => {
  const message = "Do not include payment functionality.";
  const [result] = applyNegationAndMaybeGuard(
    [makeItem({ detail: "Payment functionality", quote: "payment functionality" })],
    message
  );

  expect(result.label).toBe("excluded");
  expect(result.guardNote).toContain("Do not");
});

test("keeps confirmed clause separate from negated clause in same sentence", () => {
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

test("keeps confirmed clause separate from 'without' clause", () => {
  const message = "We need a blog without comments.";
  const [blog, comments] = applyNegationAndMaybeGuard(
    [
      makeItem({ id: "ai-1", detail: "Blog", quote: "We need a blog" }),
      makeItem({ id: "ai-2", detail: "Comments", quote: "without comments" }),
    ],
    message
  );

  expect(blog.label).toBe("confirmed");
  expect(comments.label).toBe("excluded");
});

test("keeps undecided phrasing unclear instead of excluded", () => {
  const message = "We are not sure about the budget yet.";
  const [budget] = applyNegationAndMaybeGuard(
    [makeItem({ category: "budget", detail: "Budget", quote: "budget yet" })],
    message
  );

  expect(budget.label).toBe("unclear");
  expect(budget.guardNote).toContain("not sure");
});

test("does not flip benign negation phrases like don't forget", () => {
  const message = "Don't forget a contact form.";
  const [form] = applyNegationAndMaybeGuard(
    [makeItem({ detail: "Contact form", quote: "contact form" })],
    message
  );

  expect(form.label).toBe("confirmed");
});

test("guards Hinglish tentative wording (shayad / baad mein)", () => {
  const message = "Shayad blog baad mein add karenge.";
  const [blog] = applyNegationAndMaybeGuard(
    [makeItem({ detail: "Blog", quote: "blog" })],
    message
  );

  expect(blog.label).toBe("unclear");
  expect(blog.question).toBeTruthy();
  expect(blog.guardNote?.toLowerCase()).toContain("shayad");
});

test("guards Hinglish explicit exclusions (nahi chahiye / mat daalna)", () => {
  const message = "Payment gateway nahi chahiye. Login mat daalna.";
  const [payment, login] = applyNegationAndMaybeGuard(
    [
      makeItem({ id: "ai-1", detail: "Payment gateway", quote: "Payment gateway" }),
      makeItem({ id: "ai-2", detail: "Login", quote: "Login" }),
    ],
    message
  );

  expect(payment.label).toBe("excluded");
  expect(login.label).toBe("excluded");
});

test("guards Hinglish undecided phrasing without turning it excluded", () => {
  const message = "Budget abhi decide nahi hua.";
  const [budget] = applyNegationAndMaybeGuard(
    [makeItem({ category: "budget", detail: "Budget", quote: "Budget abhi decide nahi hua" })],
    message
  );

  expect(budget.label).toBe("unclear");
});
