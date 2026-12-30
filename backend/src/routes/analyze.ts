import { Router } from "express";
import { analyzeWithAI, getGeminiFailureDiagnostic } from "../../lib/ai";
import { buildCoverage } from "../../lib/coverage";
import { fallbackAnalyze } from "../../lib/fallback";
import { addMissing } from "../../lib/gaps";
import type { AnalyzeResponse } from "../../lib/types";
import { checkMessage, rateLimited } from "../../lib/validate";
import { verifyItems } from "../../lib/verify";

export const analyzeRouter = Router();

analyzeRouter.post("/", async (request, response) => {
  const forwarded = request.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip =
    forwarded || request.get("x-real-ip")?.trim() || request.ip || "unknown";

  if (rateLimited(ip)) {
    response.status(429).json({
      error: "Too many requests. Please wait a minute and try again.",
    });
    return;
  }

  const body: unknown = request.body;
  if (typeof body !== "object" || body === null) {
    response.status(400).json({ error: "Invalid JSON body." });
    return;
  }

  const checked = checkMessage((body as { message?: unknown }).message);
  if (!checked.ok) {
    response.status(400).json({ error: checked.error });
    return;
  }

  try {
    const aiItems = await analyzeWithAI(checked.message);
    const verifiedItems = verifyItems(aiItems, checked.message);
    const items = addMissing(verifiedItems);
    const coverage = buildCoverage(checked.message, verifiedItems);
    response.json({
      items,
      mode: "ai",
      coverage: coverage.segments,
      missedCount: coverage.missedCount,
    } satisfies AnalyzeResponse);
  } catch (error) {
    console.error("Gemini analysis failed:", getGeminiFailureDiagnostic(error));
    const fallbackItems = fallbackAnalyze(checked.message);
    const items = addMissing(fallbackItems);
    const coverage = buildCoverage(checked.message, fallbackItems);
    response.json({
      items,
      mode: "fallback",
      notice: "AI is unavailable, so this is a basic rule-based result.",
      coverage: coverage.segments,
      missedCount: coverage.missedCount,
    } satisfies AnalyzeResponse);
  }
});
