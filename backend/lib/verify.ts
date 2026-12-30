import type { AiOutput } from "./validate";
import { applyNegationAndMaybeGuard } from "./guard";
import type { Item } from "./types";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function verifyItems(items: AiOutput["items"], message: string): Item[] {
  const source = normalize(message);
  const verified: Item[] = items.map((raw, index) => {
    const item = { ...raw, detail: raw.detail || raw.quote || "Unnamed request" };
    const normalizedQuote = item.quote ? normalize(item.quote) : "";
    const found = normalizedQuote.length > 0 && source.includes(normalizedQuote);
    const undecidedText =
      /\b(?:not\s+sure|not\s+decided|undecided|decide\s+nahi|decide\s+nahin|pata\s+nahi|abhi\s+pakka\s+nahi|pakka\s+nahi|tbd)\b/i.test(
        `${normalizedQuote} ${source}`
      );
    const label = !found || undecidedText ? "unclear" : item.label;
    return {
      ...item,
      id: `ai-${index + 1}`,
      label,
      quote: found ? item.quote : null,
      question:
        label === "unclear"
          ? item.question || `Can you confirm this: ${item.detail}?`
          : item.question,
      ...(found
        ? {}
        : {
            guardNote:
              "Downgraded to unclear: supporting quote was not found verbatim in the client message",
          }),
    };
  });
  return applyNegationAndMaybeGuard(verified, message);
}
