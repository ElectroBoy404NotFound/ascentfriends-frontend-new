import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, ErrorNote, Loading, PageHeader, Pager, Panel } from "@/components/common";
import { CATEGORY_OPTIONS, MaterialDialog, MaterialRow } from "@/components/content";
import { api, qs } from "@/lib/nidofy";
import type { Chapter, Material, Paged } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ChapterDetail() {
  const id = Number(useParams().id);
  const [category, setCategory] = useState("ALL");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [upload, setUpload] = useState(false);
  const chapter = useQuery({ queryKey: ["chapter", id], queryFn: () => api.get<Chapter>(`/chapters/${id}`) });
  const list = useQuery({
    queryKey: ["chapter-materials", id, category, search, page],
    queryFn: () => api.get<Paged<Material>>(`/chapters/${id}/materials${qs({ category: category === "ALL" ? null : category, q: search, page, size: 20 })}`),
  });

  if (chapter.isLoading) return <Loading />;
  if (chapter.error || !chapter.data) return <><PageHeader title="Chapter" /><ErrorNote error={chapter.error} /></>;
  const c = chapter.data;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setSearch(q.trim());
  };

  return (
    <>
      <PageHeader
        title={`Ch ${c.chapterNumber}. ${c.title}`}
        crumbs={[{ label: "Subjects", to: "/subjects" }, { label: c.subjectName, to: `/subjects/${c.subjectId}` }, { label: `Chapter ${c.chapterNumber}` }]}
        actions={<Button onClick={() => setUpload(true)} data-testid="upload-material-button"><Upload /> Upload material</Button>}
      />
      {c.description && <p className="-mt-1 mb-4 max-w-3xl text-muted-foreground">{c.description}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex overflow-hidden rounded border bg-white" data-testid="category-filter">
          {[{ value: "ALL", label: "All" }, ...CATEGORY_OPTIONS].map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => { setCategory(o.value); setPage(0); }}
              className={cn("border-r px-3 py-1.5 text-sm transition-colors last:border-r-0", category === o.value ? "bg-primary text-white" : "hover:bg-[#f8f9fa]")}
              data-testid={`category-filter-${o.value}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex flex-1 gap-2 sm:max-w-sm">
          <Input placeholder="Search in this chapter…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 bg-white" data-testid="chapter-search-input" />
          <Button type="submit" variant="outline" size="icon" aria-label="Search" data-testid="chapter-search-button"><Search /></Button>
        </form>
      </div>

      <Panel title={`Materials${list.data ? ` (${list.data.totalElements})` : ""}`} className="[&>div:last-child]:p-0" testid="chapter-materials-panel">
        {list.isLoading ? <div className="px-4"><Loading /></div> : list.error ? <div className="p-4"><ErrorNote error={list.error} /></div> : !list.data?.items.length ? (
          <Empty text={search || category !== "ALL" ? "Nothing matches these filters." : "No materials yet. Upload your notes!"} />
        ) : (
          <div className="divide-y">{list.data.items.map((m) => <MaterialRow key={m.id} m={m} showPlace={false} />)}</div>
        )}
      </Panel>
      {list.data && <Pager page={page} totalPages={list.data.totalPages} onPage={setPage} />}
      <MaterialDialog key={c.id} subjectId={c.subjectId} open={upload} onOpenChange={setUpload} chapterId={c.id} />
    </>
  );
}
