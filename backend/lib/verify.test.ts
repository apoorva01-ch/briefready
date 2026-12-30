import { expect, test } from "vitest";
import { verifyItems } from "./verify";

const base = {
  category: "features" as const,
  detail: "Login",
  label: "confirmed" as const,
  question: null,
  priority: 1 as const,
};

test("keeps a real quote and downgrades a fake one", () => {
  const [real, fake] = verifyItems(
    [{ ...base, quote: "contact  FORM" }, { ...base, quote: "user login" }],
    "We need a contact form."
  );
  expect(real.label).toBe("confirmed");
  expect(fake.label).toBe("unclear");
  expect(fake.quote).toBeNull();
  expect(fake.guardNote).toContain("quote");
});

test("applies negation and maybe guard automatically after quote verification", () => {
  const [tentative, negated] = verifyItems(
    [
      { ...base, detail: "Blog", quote: "a blog" },
      { ...base, detail: "Payment", quote: "payment functionality" },
    ],
    "Maybe we need a blog. Do not include payment functionality."
  );
  expect(tentative.label).toBe("unclear");
  expect(negated.label).toBe("excluded");
});
