import { z } from "zod";
import type { Category, Label } from "./types";

export const MAX_LENGTH = 4000;

export function checkMessage(input: unknown): { ok: true; message: string } | { ok: false; error: string } {
  if (typeof input !== "string") return { ok: false, error: "Please paste a message." };
  const message = input.trim();
  if (message.length === 0) return { ok: false, error: "The message is empty. Paste a client request." };
  if (message.length > MAX_LENGTH) return { ok: false, error: `The message is too long. Keep it under ${MAX_LENGTH} characters.` };
  return { ok: true, message };
}

const hits = new Map<string, number[]>();

export function resetRateLimits(): void {
  hits.clear();
}

export function rateLimited(ip: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now();

  // Periodically prune stale IP buckets so memory stays bounded.
  if (hits.size > 500) {
    for (const [key, timestamps] of hits) {
      const active = timestamps.filter((t) => now - t < windowMs);
      if (active.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, active);
      }
    }
  }

  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

const labels = ["confirmed", "unclear", "excluded"] as const satisfies readonly Label[];
const categories = ["pages", "features", "content", "deadline", "budget", "done", "other"] as const satisfies readonly Category[];

export const aiOutputSchema = z.object({
  items: z.array(
    z.object({
      category: z.enum(categories).catch("other"),
      detail: z.string().default("").catch(""),
      label: z.enum(labels).catch("unclear"),
      quote: z.string().nullable().catch(null),
      question: z.string().nullable().catch(null),
      priority: z.union([z.literal(1), z.literal(2), z.literal(3)]).catch(2),
    })
  ),
});

export type AiOutput = z.infer<typeof aiOutputSchema>;
