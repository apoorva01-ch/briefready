import { expect, test, vi } from "vitest";
import {
  analyzeWithAI,
  GeminiIntegrationError,
  getGeminiFailureDiagnostic,
} from "./ai";

test("reports missing API key before making a request", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  await expect(analyzeWithAI("Need a page")).rejects.toMatchObject({
    category: "missing_api_key",
  });
  vi.unstubAllEnvs();
});

test("retries invalid JSON once and succeeds", async () => {
  let calls = 0;
  const items = await analyzeWithAI("Need a home page", {
    maxAttempts: 2,
    retryDelayMs: 0,
    generateText: async () => {
      calls += 1;
      if (calls === 1) return "not json";
      return JSON.stringify({
        items: [{
          category: "pages",
          detail: "Home page",
          label: "confirmed",
          quote: "home page",
          question: null,
          priority: 1,
        }],
      });
    },
  });
  expect(calls).toBe(2);
  expect(items).toHaveLength(1);
});

test("diagnostics do not expose raw errors", () => {
  expect(
    getGeminiFailureDiagnostic(new GeminiIntegrationError("missing_api_key"))
  ).not.toHaveProperty("message");
});
