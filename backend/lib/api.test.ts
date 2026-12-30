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
  await new Promise<void>((resolve) => {
    server = createApp().listen(0, () => {
      baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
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

test("health, CORS, validation, fallback, and 404 behavior", async () => {
  const health = await fetch(`${baseUrl}/health`);
  expect(health.status).toBe(200);
  expect((await health.json()).status).toBe("ok");

  const cors = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "http://localhost:3000" },
  });
  expect(cors.headers.get("access-control-allow-origin")).toBe(
    "http://localhost:3000"
  );

  const empty = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: " " }),
  });
  expect(empty.status).toBe(400);

  const fallback = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Maybe add a blog. Payment nahi chahiye." }),
  });
  expect(fallback.status).toBe(200);
  expect((await fallback.json()).mode).toBe("fallback");

  expect((await fetch(`${baseUrl}/missing`)).status).toBe(404);
});
