import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createApp } from "../src/server";
import { resetRateLimits } from "./validate";

let server: Server;
let baseUrl: string;

beforeEach(async () => {
  resetRateLimits();
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("FRONTEND_ORIGIN", "http://localhost:3000");

  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const address = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("GET /health returns ok status and security headers", async () => {
  const response = await fetch(`${baseUrl}/health`);
  const body = (await response.json()) as Record<string, unknown>;

  expect(response.status).toBe(200);
  expect(body.status).toBe("ok");
  expect(body.aiConfigured).toBe(false);
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(response.headers.get("x-frame-options")).toBe("DENY");
  expect(response.headers.get("x-powered-by")).toBeNull();
});

test("CORS allows configured origin and blocks disallowed origin", async () => {
  const allowed = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "http://localhost:3000" },
  });
  expect(allowed.headers.get("access-control-allow-origin")).toBe(
    "http://localhost:3000"
  );

  const disallowed = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://evil.example" },
  });
  expect(disallowed.headers.get("access-control-allow-origin")).toBeNull();
});

test("POST /api/analyze rejects empty message and invalid JSON", async () => {
  const empty = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "   " }),
  });
  expect(empty.status).toBe(400);

  const invalidJson = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{bad json",
  });
  expect(invalidJson.status).toBe(400);
});

test("POST /api/analyze returns 413 for oversized payloads", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "x".repeat(20_000) }),
  });
  expect(response.status).toBe(413);
});

test("POST /api/analyze falls back safely with coverage and enforces 429 rate limit", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "Humein ek simple site chahiye. Payment nahi chahiye. Extra note here.",
    }),
  });
  expect(response.status).toBe(200);
  const body = (await response.json()) as {
    mode: string;
    items: Array<{ label: string }>;
    coverage: Array<{ status: string }>;
    missedCount: number;
  };
  expect(body.mode).toBe("fallback");
  expect(body.items.some((item) => item.label === "excluded")).toBe(true);
  expect(body.coverage.length).toBeGreaterThan(0);
  expect(body.missedCount).toBe(1);

  let got429 = false;
  for (let i = 0; i < 12; i++) {
    const attempt = await fetch(`${baseUrl}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": "203.0.113.5",
      },
      body: JSON.stringify({ message: "Simple site soon." }),
    });
    if (attempt.status === 429) {
      got429 = true;
      break;
    }
  }
  expect(got429).toBe(true);
});

test("unknown routes return 404 JSON error", async () => {
  const response = await fetch(`${baseUrl}/does-not-exist`);
  expect(response.status).toBe(404);
});
