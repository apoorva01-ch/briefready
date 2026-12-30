import type { CoverageStatus, Item, TextSegment } from "./types";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function splitIntoSentences(message: string): string[] {
  return message
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function segmentMatchesItem(normalizedSentence: string, item: Item): boolean {
  if (!item.quote) return false;
  const normalizedQuote = normalize(item.quote);
  if (!normalizedQuote) return false;
  if (normalizedSentence.includes(normalizedQuote)) return true;
  const strippedSentence = normalizedSentence.replace(/[.!?,;:]+$/g, "").trim();
  return strippedSentence.length >= 6 && normalizedQuote.includes(strippedSentence);
}

function resolveStatus(matchingItems: Item[]): CoverageStatus {
  if (matchingItems.length === 0) return "missed";
  if (matchingItems.some((item) => item.label === "unclear")) return "attention";
  if (matchingItems.some((item) => item.label === "excluded")) return "excluded";
  return "confirmed";
}

export function buildCoverage(
  message: string,
  items: Item[]
): { segments: TextSegment[]; missedCount: number } {
  const sentences = splitIntoSentences(message);
  const quotedItems = items.filter((item) => Boolean(item.quote));
  const segments = sentences.map((text, index) => {
    const matchingItems = quotedItems.filter((item) =>
      segmentMatchesItem(normalize(text), item)
    );
    return {
      id: `seg-${index + 1}`,
      text,
      status: resolveStatus(matchingItems),
      itemIds: matchingItems.map((item) => item.id),
    };
  });
  return {
    segments,
    missedCount: segments.filter((segment) => segment.status === "missed").length,
  };
}
