import type { Category, Item } from "./types";

interface WordRule {
  category: Category;
  priority: 1 | 2;
  question: string;
}

const WORD_RULES: Record<string, WordRule> = {
  modern: { category: "other", priority: 2, question: "What style or reference sites do you have in mind for 'modern'?" },
  simple: { category: "other", priority: 2, question: "Which pages or features should stay minimal?" },
  quickly: { category: "deadline", priority: 1, question: "What exact date do you need this finished by?" },
  soon: { category: "deadline", priority: 1, question: "What exact date do you need this finished by?" },
  asap: { category: "deadline", priority: 1, question: "What exact date or deadline is required?" },
  maybe: { category: "other", priority: 2, question: "Is this included in scope or optional for later?" },
  later: { category: "other", priority: 2, question: "Should this be part of this phase or left out for now?" },
  nice: { category: "other", priority: 2, question: "What specifically would make this feel 'nice' to you?" },
  good: { category: "other", priority: 2, question: "What specific criteria will show this is 'good'?" },
  jaldi: { category: "deadline", priority: 1, question: "Exact delivery date kya hogi?" },
  shayad: { category: "other", priority: 2, question: "Is this required in this phase or optional for later?" },
  shaayad: { category: "other", priority: 2, question: "Is this required in this phase or optional for later?" },
  achha: { category: "other", priority: 2, question: "What specific outcome would feel 'achha' (good)?" },
  accha: { category: "other", priority: 2, question: "What specific outcome would feel 'accha' (good)?" },
  badiya: { category: "other", priority: 2, question: "Can you share clear criteria for 'badiya'?" },
  badhiya: { category: "other", priority: 2, question: "Can you share clear criteria for 'badhiya'?" },
  thoda: { category: "other", priority: 2, question: "Can you specify the exact scope instead of 'thoda'?" },
};

const FLAGGED_WORDS_PATTERN =
  /\b(modern|simple|quickly|soon|asap|maybe|later|nice|good|jaldi|shayad|shaayad|achha|accha|badiya|badhiya|thoda)\b/gi;

export function fallbackAnalyze(message: string): Item[] {
  const seen = new Set<string>();
  const items: Item[] = [];

  for (const match of message.matchAll(FLAGGED_WORDS_PATTERN)) {
    const quote = match[0];
    const key = quote.toLowerCase();
    if (seen.has(key)) continue;
    const rule = WORD_RULES[key];
    if (!rule) continue;
    seen.add(key);
    items.push({
      id: `fallback-${items.length + 1}`,
      category: rule.category,
      detail: `Vague wording: "${quote}"`,
      label: "unclear",
      quote,
      question: rule.question,
      priority: rule.priority,
    });
  }

  const exclusionPatterns: Array<{ pattern: RegExp; quote: (value: string) => string }> = [
    { pattern: /\b(?:do\s+not|don't|dont)\s+(?:include|add|need|want)\s+[^.!?,;\n]{2,50}/gi, quote: (value) => value },
    { pattern: /\b(?:no|without)\s+(?:login|auth|payment|payments|checkout|blog|admin|dashboard)\b/gi, quote: (value) => value },
    { pattern: /\b[^.!?,;\n]{2,40}\s+(?:nahi|nahin|nhi)\s+chahiye\b/gi, quote: (value) => value.trim() },
    { pattern: /\bmat\s+(?:daalna|daalo|rakhna|rakho|lagao|add\s+karna|banana)\b/gi, quote: (value) => value },
  ];

  for (const rule of exclusionPatterns) {
    for (const match of message.matchAll(rule.pattern)) {
      const quote = rule.quote(match[0]);
      const key = quote.toLowerCase();
      if (!quote || seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: `fallback-${items.length + 1}`,
        category: "features",
        detail: `Explicitly excluded: "${quote}"`,
        label: "excluded",
        quote,
        question: null,
        priority: 1,
      });
    }
  }
  return items;
}
