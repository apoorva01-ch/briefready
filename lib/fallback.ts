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
};

const FLAGGED_WORDS_PATTERN = /\b(modern|simple|quickly|soon|asap|maybe|later|nice|good)\b/gi;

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

  return items;
}
