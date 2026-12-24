import type { Material } from "@/lib/types";

/** Short "where is it filed" label for lists. */
export const placeLabel = (m: Material) =>
  m.chapters.length > 1
    ? `${[...new Set(m.chapters.map((c) => c.subjectName))].join(", ")} · ${m.chapters.length} chapters`
    : `${m.subjectName} · ${m.chapterTitle}`;
