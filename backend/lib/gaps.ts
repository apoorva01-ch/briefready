import type { Category, Item } from "./types";

const required: [Category, string, string, 1 | 2][] = [
  ["pages", "Pages", "Which pages do you need?", 1],
  ["features", "Features", "What should visitors be able to do on the site?", 1],
  ["deadline", "Deadline", "By what date do you need it?", 1],
  ["content", "Content", "Who will provide the text, images and branding?", 2],
  ["budget", "Budget", "What budget range do you have in mind?", 2],
  ["done", "Definition of done", "What must be true for you to call the work complete?", 2],
];

export function addMissing(items: Item[]): Item[] {
  const covered = new Set(items.map((item) => item.category));
  return [
    ...items,
    ...required
      .filter(([category]) => !covered.has(category))
      .map(([category, detail, question, priority]) => ({
        id: `missing-${category}`,
        category,
        detail,
        label: "missing" as const,
        quote: null,
        question,
        priority,
      })),
  ];
}
