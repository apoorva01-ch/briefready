export type Label = "confirmed" | "unclear" | "missing" | "excluded";

export type Category =
  | "pages" | "features" | "content" | "deadline"
  | "budget" | "done" | "other";

export interface Item {
  id: string;
  category: Category;
  detail: string;
  label: Label;
  quote: string | null;
  question: string | null;
  priority: 1 | 2 | 3; // 1 = affects scope or deadline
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
