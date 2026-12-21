import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, ErrorNote, Loading, PageHeader } from "@/components/common";
import { SubjectDialog } from "@/components/content";
import { api } from "@/lib/nidofy";
import type { Subject } from "@/lib/types";

const TONES = ["#0d6efd", "#198754", "#ffc107", "#dc3545", "#6f42c1", "#0dcaf0", "#fd7e14", "#20c997"];

export default function Subjects() {
  const [open, setOpen] = useState(false);
  const { data, isLoading, error } = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const subjects = [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Subjects & Notes"
        crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Subjects" }]}
        actions={<Button onClick={() => setOpen(true)} data-testid="new-subject-button"><Plus /> New subject</Button>}
      />
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : !subjects.length ? <Empty text="No subjects yet. Create the first one." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.map((s, i) => (
            <Link
              key={s.id}
              to={`/subjects/${s.id}`}
              className="group animate-rise rounded-md border border-l-4 bg-white p-5 transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderLeftColor: TONES[i % TONES.length], animationDelay: `${i * 40}ms` }}
              data-testid={`subject-card-${s.id}`}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold group-hover:text-primary">{s.name}</h2>
                <BookOpen className="size-5 text-[#ced4da]" />
              </div>
              <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{s.description || "No description"}</p>
              <div className="mt-4 flex gap-4 text-sm">
                <span><b>{s.chapterCount}</b> <span className="text-muted-foreground">chapters</span></span>
                <span><b>{s.testPaperCount}</b> <span className="text-muted-foreground">test papers</span></span>
              </div>
            </Link>
          ))}
        </div>
      )}
      {open && <SubjectDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}
