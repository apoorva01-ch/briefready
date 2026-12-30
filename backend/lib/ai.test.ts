import { ApiError } from "@google/genai";
import { expect, test, vi } from "vitest";
import {
  analyzeWithAI,
  GeminiIntegrationError,
  getGeminiFailureDiagnostic,
  isRetryableGeminiError,
} from "./ai";

test("reports a missing API key before making an API request", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");

  await expect(analyzeWithAI("A sample request")).rejects.toMatchObject({
    category: "missing_api_key",
  });

  vi.unstubAllEnvs();
});

test("diagnostics do not include raw error messages", () => {
  const diagnostic = getGeminiFailureDiagnostic(
    new GeminiIntegrationError("missing_api_key")
  );

  expect(diagnostic.category).toBe("missing_api_key");
  expect(diagnostic).not.toHaveProperty("message");
});

test("classifies invalid key, unavailable model, and quota errors by status", () => {
  expect(
    getGeminiFailureDiagnostic(new ApiError({ message: "Unauthorized", status: 401 }))
      .category
  ).toBe("invalid_api_key");
  expect(
    getGeminiFailureDiagnostic(new ApiError({ message: "Not found", status: 404 }))
      .category
  ).toBe("model_unavailable");
  expect(
    getGeminiFailureDiagnostic(
      new ApiError({ message: "Quota exceeded", status: 429 })
    ).category
  ).toBe("quota_or_billing");
  expect(
    getGeminiFailureDiagnostic(
      new ApiError({ message: "Billing account disabled", status: 403 })
    ).category
  ).toBe("quota_or_billing");
  expect(
    getGeminiFailureDiagnostic(
      new ApiError({
        message: "API key not valid",
        status: 400,
      })
    ).category
  ).toBe("invalid_api_key");
});

test("classifies timeout, network, and invalid response errors", () => {
  const timeout = new Error("The request was aborted");
  timeout.name = "AbortError";

  expect(getGeminiFailureDiagnostic(timeout).category).toBe("request_timeout");
  expect(
    getGeminiFailureDiagnostic(new TypeError("fetch failed")).category
  ).toBe("network_error");
  expect(
    getGeminiFailureDiagnostic(new SyntaxError("Unexpected token")).category
  ).toBe("invalid_response_format");
});

test("retries transient failures once and succeeds", async () => {
  let calls = 0;
  const items = await analyzeWithAI("Need a home page.", {
    maxAttempts: 2,
    retryDelayMs: 0,
    generateText: async () => {
      calls += 1;
      if (calls === 1) {
        return "not valid json";
      }
      return JSON.stringify({
        items: [
          {
            category: "pages",
            detail: "Home page",
            label: "confirmed",
            quote: "home page",
            question: null,
            priority: 1,
          },
        ],
      });
    },
  });

  expect(calls).toBe(2);
  expect(items).toHaveLength(1);
});

test("does not retry non-retryable auth or quota errors", async () => {
  let calls = 0;
  await expect(
    analyzeWithAI("Need a home page.", {
      maxAttempts: 2,
      retryDelayMs: 0,
      generateText: async () => {
        calls += 1;
        throw new ApiError({ message: "Unauthorized", status: 401 });
      },
    })
  ).rejects.toBeDefined();

  expect(calls).toBe(1);
  expect(
    isRetryableGeminiError(new ApiError({ message: "Quota exceeded", status: 429 }))
  ).toBe(false);
  expect(isRetryableGeminiError(new TypeError("fetch failed"))).toBe(true);
});
