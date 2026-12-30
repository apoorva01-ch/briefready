import type { Category, Item } from "./types";

interface WordRule {
  category: Category;
  priority: 1 | 2;
  question: string;
}

const WORD_RULES: Record<string, WordRule> = {
  modern: {
    category: "other",
    priority: 2,
    question: "What style or reference sites do you have in mind for 'modern'?",
  },
  simple: {
    category: "other",
    priority: 2,
    question: "Which pages or features should stay minimal?",
  },
  quickly: {
    category: "deadline",
    priority: 1,
    question: "What exact date do you need this finished by?",
  },
  soon: {
    category: "deadline",
    priority: 1,
    question: "What exact date do you need this finished by?",
  },
  asap: {
    category: "deadline",
    priority: 1,
    question: "What exact date or deadline is required?",
  },
  maybe: {
    category: "other",
    priority: 2,
    question: "Is this included in scope or optional for later?",
  },
  later: {
    category: "other",
    priority: 2,
    question: "Should this be part of this phase or left out for now?",
  },
  nice: {
    category: "other",
    priority: 2,
    question: "What specifically would make this feel 'nice' to you?",
  },
  good: {
    category: "other",
    priority: 2,
    question: "What specific criteria will show this is 'good'?",
  },
  // Hinglish vague and tentative terms (Roman script)
  jaldi: {
    category: "deadline",
    priority: 1,
    question: "Exact delivery date kya hogi? (What exact date do you need this by?)",
  },
  shayad: {
    category: "other",
    priority: 2,
    question: "Is this required in this phase or optional for later?",
  },
  shaayad: {
    category: "other",
    priority: 2,
    question: "Is this required in this phase or optional for later?",
  },
  achha: {
    category: "other",
    priority: 2,
    question: "What specific design or outcome would feel 'achha' (good) to you?",
  },
  accha: {
    category: "other",
    priority: 2,
    question: "What specific design or outcome would feel 'accha' (good) to you?",
  },
  badiya: {
    category: "other",
    priority: 2,
    question: "Can you share reference sites or clear criteria for 'badiya'?",
  },
  badhiya: {
    category: "other",
    priority: 2,
    question: "Can you share reference sites or clear criteria for 'badhiya'?",
  },
  thoda: {
    category: "other",
    priority: 2,
    question: "Can you specify the exact scope instead of 'thoda' (a bit)?",
  },
};

const FLAGGED_WORDS_PATTERN =
  /\b(modern|simple|quickly|soon|asap|maybe|later|nice|good|jaldi|shayad|shaayad|achha|accha|badiya|badhiya|thoda)\b/gi;

const PHRASE_RULES: Array<{
  pattern: RegExp;
  label: "unclear" | "excluded";
  category: Category;
  priority: 1 | 2;
  detail: (quote: string) => string;
  question: string | null;
}> = [
  {
    pattern: /\bbaad\s+mei?n\b/gi,
    label: "unclear",
    category: "other",
    priority: 2,
    detail: (quote) => `Tentative timing: "${quote}"`,
    question: "Should this be included in phase 1 or kept for a later phase?",
  },
  {
    pattern: /\bdekh\s+lenge\b/gi,
    label: "unclear",
    category: "other",
    priority: 2,
    detail: (quote) => `Undecided scope: "${quote}"`,
    question: "When will this item be finalized — before development starts?",
  },
  {
    pattern: /\b(?:do\s+not|don't|dont)\s+(?:include|add|need|want)\s+[^.!?,;\n]{2,50}/gi,
    label: "excluded",
    category: "features",
    priority: 1,
    detail: (quote) => `Explicitly excluded: "${quote}"`,
    question: null,
  },
  {
    pattern: /\b(?:no|without)\s+(?:login|auth|payment|payments|checkout|blog|admin|dashboard)\b/gi,
    label: "excluded",
    category: "features",
    priority: 1,
    detail: (quote) => `Explicitly excluded: "${quote}"`,
    question: null,
  },
  {
    pattern: /\b[^.!?,;\n]{2,40}\s+(?:nahi|nahin|nhi)\s+chahiye\b/gi,
    label: "excluded",
    category: "features",
    priority: 1,
    detail: (quote) => `Explicitly excluded: "${quote.trim()}"`,
    question: null,
  },
  {
    pattern: /\bmat\s+(?:daalna|daalo|rakhna|rakho|lagao|add\s+karna|banana)\b/gi,
    label: "excluded",
    category: "features",
    priority: 1,
    detail: (quote) => `Explicitly excluded: "${quote}"`,
    question: null,
  },
];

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

  for (const phraseRule of PHRASE_RULES) {
    for (const match of message.matchAll(phraseRule.pattern)) {
      const quote = match[0].trim();
      const key = quote.toLowerCase();
      if (!quote || seen.has(key)) continue;

      seen.add(key);
      items.push({
        id: `fallback-${items.length + 1}`,
        category: phraseRule.category,
        detail: phraseRule.detail(quote),
        label: phraseRule.label,
        quote,
        question: phraseRule.question,
        priority: phraseRule.priority,
      });
    }
  }

  return items;
}
