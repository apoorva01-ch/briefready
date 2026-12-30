import type { Item, Label } from "./types";

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function splitIntoClauses(message: string): string[] {
  return message
    .split(
      /(?:[.!?\n]+|;+|\s*,\s*|\b(?:but|however|although|except|lekin|magar)\b|\band\s+(?=(?:no|not|never|without|don't|do\s+not|dont|maybe|might|shayad)\b)|\baur\s+(?=(?:nahi|nahin|nhi|mat|bina|shayad)\b)|\s+(?=(?:without|bina)\b))/gi
    )
    .map((part) => part.trim())
    .filter(Boolean);
}

function findMatchingClause(message: string, quote: string): string {
  const normalizedQuote = normalizeForMatch(quote);
  if (!normalizedQuote) return "";

  const clauses = splitIntoClauses(message);
  for (const clause of clauses) {
    if (normalizeForMatch(clause).includes(normalizedQuote)) {
      return clause;
    }
  }

  // Fallback to sentence containing the quote if it spans a comma or clause boundary.
  const sentences = message
    .split(/[.!?\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const sentence of sentences) {
    if (normalizeForMatch(sentence).includes(normalizedQuote)) {
      return sentence;
    }
  }

  return quote;
}

const BENIGN_NEGATION_PHRASES = [
  /\b(?:don't|do not|dont)\s+forget\b/gi,
  /\bnot\s+only\b/gi,
  /\bno\s+(?:problem|worries|issue|issues|rush|hurry)\b/gi,
  /\bkoi\s+(?:issue|problem|dikkat)\s+nahi\b/gi,
];

function stripBenignPhrases(clause: string): string {
  let cleaned = clause;
  for (const pattern of BENIGN_NEGATION_PHRASES) {
    cleaned = cleaned.replace(pattern, " ");
  }
  return cleaned;
}

const UNDECIDED_PATTERN =
  /\b(?:not\s+sure|not\s+decided|undecided|don't\s+know|do\s+not\s+know|to\s+be\s+decided|tbd|pata\s+nahi|pata\s+nahin|decide\s+nahi|decide\s+nahin|confirm\s+nahi|confirm\s+nahin|abhi\s+pakka\s+nahi|pakka\s+nahi)\b/i;

const TENTATIVE_PATTERN =
  /\b(?:maybe|might|possibly|perhaps|probably|optional|if\s+possible|if\s+needed|if\s+time|nice\s+to\s+have|would\s+be\s+nice|later|eventually|future|phase\s*2|v2|next\s+phase|someday|not\s+yet|soon|quickly|asap|shayad|shaayad|shyd|baad\s+mein|baad\s+me|agar\s+possible|agar\s+ho\s+sake|ho\s+sakta|dekh\s+lenge|soch\s+rahe|soch\s+raha|soch\s+rahi|tentative)\b/i;

const NEGATION_PATTERN =
  /\b(?:do\s+not|don't|dont|doesn't|does\s+not|didn't|did\s+not|won't|will\s+not|can't|cannot|never|without|exclude|excluded|skip|omit|remove|no\s+need|not\s+needed|not\s+required|not\s+wanted|no|not|nahi\s+chahiye|nahin\s+chahiye|nahi\s+hona|nahin\s+hona|nhi\s+chahiye|mat\s+daal(?:na|o)?|mat\s+rakh(?:na|o)?|mat\s+lagao|mat\s+add|mat\s+banana|hata\s+do|bina|nahi|nahin|nhi)\b/i;

export interface GuardResult {
  label: Label;
  question: string | null;
  guardNote?: string;
}

function buildQuestion(item: Item, reason: "undecided" | "tentative"): string {
  if (item.question && item.question.trim().length > 0) {
    return item.question;
  }
  if (reason === "undecided") {
    return `Has "${item.detail}" been decided yet, or is it still open?`;
  }
  return `Should "${item.detail}" be included in this release or kept for later?`;
}

export function evaluateGuard(item: Item, message: string): GuardResult {
  // Missing items have no source quote to guard.
  if (item.label === "missing" || !item.quote) {
    return { label: item.label, question: item.question };
  }

  const clause = findMatchingClause(message, item.quote);
  const cleaned = stripBenignPhrases(clause);
  const isAlreadyExcluded = item.label === "excluded";

  // 1. Undecided wording always stays "unclear" (never confirmed or mistakenly excluded).
  const undecidedMatch = cleaned.match(UNDECIDED_PATTERN);
  if (undecidedMatch && item.label !== "unclear") {
    return {
      label: "unclear",
      question: buildQuestion(item, "undecided"),
      guardNote: `Marked unclear by guard: undecided wording ("${undecidedMatch[0]}")`,
    };
  }

  // 2. Tentative / "maybe" wording must never be marked "confirmed".
  const tentativeMatch = cleaned.match(TENTATIVE_PATTERN);
  if (tentativeMatch && item.label === "confirmed") {
    return {
      label: "unclear",
      question: buildQuestion(item, "tentative"),
      guardNote: `Downgraded to unclear by guard: tentative wording ("${tentativeMatch[0]}")`,
    };
  }

  // 3. Explicit negation must never be marked "confirmed" (or deliverable).
  const negationMatch = cleaned.match(NEGATION_PATTERN);
  if (negationMatch && !isAlreadyExcluded) {
    const isTemporalLater = /\b(?:for\s+now|abhi|currently|at\s+first|phase\s*1)\b/i.test(
      cleaned
    );
    return {
      label: "excluded",
      question: item.question,
      guardNote: isTemporalLater
        ? `Marked excluded for current scope by guard: negation ("${negationMatch[0]}")`
        : `Marked excluded by guard: negation ("${negationMatch[0]}")`,
    };
  }

  return { label: item.label, question: item.question };
}

export function applyNegationAndMaybeGuard(
  items: Item[],
  message: string
): Item[] {
  return items.map((item) => {
    const guarded = evaluateGuard(item, message);
    if (!guarded.guardNote) return item;

    return {
      ...item,
      label: guarded.label,
      question: guarded.question,
      guardNote: item.guardNote
        ? `${item.guardNote}; ${guarded.guardNote}`
        : guarded.guardNote,
    };
  });
}
