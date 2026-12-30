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
    const quote = item.quote ? normalize(item.quote) : "";
    const found = quote.length > 0 && source.includes(quote);
    const label = found ? item.label : "unclear";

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
