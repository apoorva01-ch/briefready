export type Label = "confirmed" | "unclear" | "missing" | "excluded";

export type Category =
  | "pages"
  | "features"
  | "content"
  | "deadline"
  | "budget"
  | "done"
  | "other";

export interface Item {
  id: string;
  category: Category;
  detail: string;
  label: Label;
  quote: string | null;
  question: string | null;
  priority: 1 | 2 | 3;
  edited?: boolean;
  guardNote?: string;
}

export type CoverageStatus = "confirmed" | "attention" | "excluded" | "missed";

export interface TextSegment {
  id: string;
  text: string;
  status: CoverageStatus;
  itemIds: string[];
}

export interface AnalyzeResponse {
  items: Item[];
  mode: "ai" | "fallback";
  notice?: string;
  coverage?: TextSegment[];
  missedCount?: number;
}

export interface HealthResponse {
  status: string;
  service?: string;
  aiConfigured?: boolean;
  model?: string;
  timestamp?: string;
}

export interface MaskResult {
  maskedText: string;
  emailsMasked: number;
  phonesMasked: number;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

function apiUrl(path: string): string {
  return `${API_BASE_URL.replace(/\/$/, "")}${path}`;
}

export function maskSensitiveData(input: string): MaskResult {
  let emailsMasked = 0;
  let phonesMasked = 0;

  const withoutEmails = input.replace(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    () => {
      emailsMasked += 1;
      return "[email removed]";
    }
  );

  const maskedText = withoutEmails.replace(
    /(?:\+?\d[\d\s\-()]{7,}\d)/g,
    (match) => {
      const digits = match.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) return match;
      phonesMasked += 1;
      return "[phone removed]";
    }
  );

  return { maskedText, emailsMasked, phonesMasked };
}

export async function checkBackendHealth(): Promise<HealthResponse> {
  const response = await fetch(apiUrl("/health"), {
    method: "GET",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Health check failed (${response.status}).`);
  }
  return (await response.json()) as HealthResponse;
}

export async function analyzeMessage(
  message: string
): Promise<AnalyzeResponse> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/api/analyze"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
  } catch {
    throw new Error(
      `Could not reach the BriefReady API at ${API_BASE_URL}. Make sure the backend server is running.`
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`The API returned an unreadable response (${response.status}).`);
  }

  if (!response.ok) {
    const errorMessage =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `The request failed with status ${response.status}.`;

    throw new Error(errorMessage);
  }

  return payload as AnalyzeResponse;
}

export function deriveSegmentStatus(
  segment: TextSegment,
  itemsById: Map<string, Item>
): CoverageStatus {
  const matched = segment.itemIds
    .map((id) => itemsById.get(id))
    .filter((item): item is Item => Boolean(item));

  if (matched.length === 0) return "missed";
  if (matched.some((item) => item.label === "unclear")) return "attention";
  if (matched.some((item) => item.label === "excluded")) return "excluded";
  return "confirmed";
}

export function formatBriefText(
  items: Item[],
  checkedDeliverableIds: Set<string>,
  mode: "ai" | "fallback",
  missedSegments: TextSegment[]
): string {
  const confirmed = items.filter((item) => item.label === "confirmed");
  const excluded = items.filter((item) => item.label === "excluded");
  const unclear = items.filter((item) => item.label === "unclear");
  const missing = items.filter((item) => item.label === "missing");

  const questions = items
    .filter(
      (item) =>
        (item.label === "unclear" || item.label === "missing") &&
        item.question &&
        item.question.trim().length > 0
    )
    .sort((a, b) => a.priority - b.priority);

  const lines: string[] = [
    "PROJECT BRIEF (Draft by BriefReady)",
    `Analysis mode: ${mode === "ai" ? "Gemini AI (quote-verified)" : "Rule-based fallback"}`,
    "",
    "CONFIRMED DELIVERABLES",
  ];

  if (confirmed.length === 0) {
    lines.push("- None confirmed yet.");
  } else {
    for (const item of confirmed) {
      const box = checkedDeliverableIds.has(item.id) ? "[x]" : "[ ]";
      const editedTag = item.edited ? " (Edited by user)" : "";
      lines.push(`- ${box} ${item.detail} [${item.category}]${editedTag}`);
    }
  }

  lines.push("", "EXCLUDED (OUT OF SCOPE)");
  if (excluded.length === 0) {
    lines.push("- None specified.");
  } else {
    for (const item of excluded) {
      const editedTag = item.edited ? " (Edited by user)" : "";
      lines.push(`- ${item.detail} [${item.category}]${editedTag}`);
    }
  }

  lines.push("", "UNCLEAR (NEEDS CLARIFICATION)");
  if (unclear.length === 0) {
    lines.push("- None flagged.");
  } else {
    for (const item of unclear) {
      const editedTag = item.edited ? " (Edited by user)" : "";
      lines.push(`- ${item.detail} [${item.category}]${editedTag}`);
    }
  }

  lines.push("", "MISSING DETAILS (TO BE CONFIRMED)");
  if (missing.length === 0) {
    lines.push("- All core categories are covered.");
  } else {
    for (const item of missing) {
      lines.push(`- ${item.detail}: To be confirmed`);
    }
  }

  lines.push("", "CLIENT QUESTIONS (HIGHEST PRIORITY FIRST)");
  if (questions.length === 0) {
    lines.push("- No open questions right now.");
  } else {
    questions.forEach((item, index) => {
      lines.push(`${index + 1}. [P${item.priority}] ${item.question}`);
    });
  }

  if (missedSegments.length > 0) {
    lines.push("", "ORIGINAL SENTENCES TO REVIEW (UNMATCHED)");
    for (const segment of missedSegments) {
      lines.push(`- "${segment.text}"`);
    }
  }

  return lines.join("\n");
}
