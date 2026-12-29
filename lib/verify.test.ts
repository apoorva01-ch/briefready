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
});