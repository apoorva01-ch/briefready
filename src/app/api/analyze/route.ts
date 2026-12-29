import { analyzeWithAI } from "../../../../lib/ai";
import { fallbackAnalyze } from "../../../../lib/fallback";
import { addMissing } from "../../../../lib/gaps";
import type { AnalyzeResponse } from "../../../../lib/types";
import { checkMessage, rateLimited } from "../../../../lib/validate";
import { verifyItems } from "../../../../lib/verify";

export async function POST(request: Request): Promise<Response> {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";

  if (rateLimited(ip)) {
    return Response.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const checked = checkMessage((body as { message?: unknown }).message);
  if (!checked.ok) {
    return Response.json({ error: checked.error }, { status: 400 });
  }

  try {
    const aiItems = await analyzeWithAI(checked.message);
    const items = addMissing(verifyItems(aiItems, checked.message));
    const payload: AnalyzeResponse = { items, mode: "ai" };
    return Response.json(payload);
  } catch (error) {
    console.error("AI failed:", error instanceof Error ? error.message : error);
    const items = addMissing(fallbackAnalyze(checked.message));
    const payload: AnalyzeResponse = {
      items,
      mode: "fallback",
      notice: "AI is unavailable, so this is a basic rule-based result.",
    };
    return Response.json(payload);
  }
}

