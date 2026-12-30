import { expect, test } from "vitest";
import { verifyItems } from "./verify";

test("keeps real quotes and downgrades invented quotes", () => {
  const result = verifyItems(
    [
      {
        category: "features",
        detail: "Contact form",
        label: "confirmed",
        quote: "contact form",
        question: null,
        priority: 1,
      },
      {
        category: "features",
        detail: "Fake login",
        label: "confirmed",
        quote: "admin login",
        question: null,
        priority: 1,
      },
    ],
    "We need a contact form."
  );
  expect(result[0].label).toBe("confirmed");
  expect(result[1].label).toBe("unclear");
  expect(result[1].quote).toBeNull();
});
