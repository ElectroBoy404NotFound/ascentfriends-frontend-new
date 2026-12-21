import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, ErrorNote, Loading, PageHeader, Pager, Panel } from "@/components/common";
import { CATEGORY_OPTIONS, MaterialRow, SimpleSelect } from "@/components/content";
import { api, qs } from "@/lib/nidofy";
import type { Material, Paged, Subject } from "@/lib/types";

export default function Materials() {
  const [subjectId, setSubjectId] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const subjects = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const list = useQuery({
    queryKey: ["materials", subjectId, category, search, page],
    queryFn: () => api.get<Paged<Material>>(`/materials${qs({
      subjectId: subjectId === "ALL" ? null : subjectId, category: category === "ALL" ? null : category, q: search, page, size: 20,
    })}`),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setSearch(q.trim());
  };

  return (
    <>
      <PageHeader title="Browse Materials" crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Materials" }]} />
      <form onSubmit={submit} className="mb-4 grid gap-3 rounded-md border bg-white p-4 md:grid-cols-[1fr_200px_160px_auto]" data-testid="materials-filter-form">
        <Input placeholder="Search titles, descriptions, text…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9" data-testid="materials-search-input" />
        <SimpleSelect
          value={subjectId}
          onChange={(v) => { setSubjectId(v); setPage(0); }}
          options={[{ value: "ALL", label: "All subjects" }, ...(subjects.data ?? []).map((s) => ({ value: String(s.id), label: s.name }))]}
          testid="materials-subject-select"
        />
        <SimpleSelect value={category} onChange={(v) => { setCategory(v); setPage(0); }} options={[{ value: "ALL", label: "All categories" }, ...CATEGORY_OPTIONS]} testid="materials-category-select" />
        <Button type="submit" data-testid="materials-search-button"><Search /> Search</Button>
      </form>
      <Panel title={`Results${list.data ? ` (${list.data.totalElements})` : ""}`} className="[&>div:last-child]:p-0" testid="materials-results">
        {list.isLoading ? <div className="px-4"><Loading /></div> : list.error ? <div className="p-4"><ErrorNote error={list.error} /></div> : !list.data?.items.length ? (
          <Empty text="No materials found." />
        ) : (
          <div className="divide-y">{list.data.items.map((m) => <MaterialRow key={m.id} m={m} />)}</div>
        )}
      </Panel>
      {list.data && <Pager page={page} totalPages={list.data.totalPages} onPage={setPage} />}
    </>
  );
}
