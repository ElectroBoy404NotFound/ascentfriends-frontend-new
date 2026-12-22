import { useQueries, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/nidofy";
import type { Subject } from "@/lib/types";

/** Selected subject ids, each with its selected chapter ids (may be none). */
export type Coverage = Record<number, number[]>;

export const coverageBody = (c: Coverage) => ({
  subjectIds: Object.keys(c).map(Number),
  chapterIds: Object.values(c).flat(),
});

export function CoveragePicker({ value, onChange, testid }: { value: Coverage; onChange: (c: Coverage) => void; testid: string }) {
  const subjects = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const selected = Object.keys(value).map(Number);
  // the subject list has no chapters, so fetch them for each ticked subject
  const details = useQueries({
    queries: selected.map((id) => ({ queryKey: ["subject", id, "chapters"], queryFn: () => api.get<Subject>(`/subjects/${id}`) })),
  });

  const toggleSubject = (id: number) => {
    const next = { ...value };
    if (id in next) delete next[id];
    else next[id] = [];
    onChange(next);
  };

  return (
    <fieldset className="space-y-1.5" data-testid={testid}>
      <legend className="mb-1.5 text-sm font-medium">Subjects and chapters</legend>
      <div className="max-h-72 space-y-1 overflow-y-auto rounded border bg-white p-2 text-sm">
        {subjects.isLoading && <p className="text-muted-foreground">Loading subjects…</p>}
        {(subjects.data ?? []).map((s) => {
          const on = s.id in value;
          const query = details[selected.indexOf(s.id)];
          const chapters = query?.data?.chapters ?? [];
          const picked = value[s.id] ?? [];
          return (
            <div key={s.id}>
              <label className="flex items-center gap-2 py-1 font-medium">
                <input type="checkbox" checked={on} onChange={() => toggleSubject(s.id)} data-testid={`${testid}-subject-${s.id}`} />
                {s.name}
              </label>
              {on && (
                <div className="ml-6 space-y-0.5">
                  {query?.isLoading && <p className="text-muted-foreground">Loading chapters…</p>}
                  {query?.isError && <p className="text-[#dc3545]">Couldn't load chapters.</p>}
                  {query?.data && !chapters.length && <p className="text-muted-foreground">No chapters yet.</p>}
                  {chapters.length > 1 && (
                    <button type="button" className="text-xs text-primary" onClick={() => onChange({ ...value, [s.id]: picked.length === chapters.length ? [] : chapters.map((c) => c.id) })}>
                      {picked.length === chapters.length ? "Clear all" : "Select all"}
                    </button>
                  )}
                  {chapters.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 py-0.5">
                      <input
                        type="checkbox"
                        checked={picked.includes(c.id)}
                        onChange={() => onChange({ ...value, [s.id]: picked.includes(c.id) ? picked.filter((x) => x !== c.id) : [...picked, c.id] })}
                        data-testid={`${testid}-chapter-${c.id}`}
                      />
                      {c.chapterNumber}. {c.title}
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
