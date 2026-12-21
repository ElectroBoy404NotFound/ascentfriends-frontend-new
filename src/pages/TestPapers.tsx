import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Upload } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, ErrorNote, Loading, PageHeader, Pager, Panel } from "@/components/common";
import { EXAM_OPTIONS, SimpleSelect, TestPaperRow } from "@/components/content";
import { api, qs } from "@/lib/nidofy";
import type { Paged, Subject, TestPaper } from "@/lib/types";

export default function TestPapers() {
  const [subjectId, setSubjectId] = useState("ALL");
  const [examType, setExamType] = useState("ALL");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const subjects = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const list = useQuery({
    queryKey: ["testpapers", subjectId, examType, search, page],
    queryFn: () => api.get<Paged<TestPaper>>(`/testpapers${qs({
      subjectId: subjectId === "ALL" ? null : subjectId, examType: examType === "ALL" ? null : examType, q: search, page, size: 20,
    })}`),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setSearch(q.trim());
  };

  return (
    <>
      <PageHeader
        title="Test Papers & Solution Keys"
        crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Test papers" }]}
        actions={<Link to="/test-papers/new" className={buttonVariants()} data-testid="upload-testpaper-link"><Upload /> Upload test paper</Link>}
      />
      <form onSubmit={submit} className="mb-4 grid gap-3 rounded-md border bg-white p-4 md:grid-cols-[1fr_200px_170px_auto]" data-testid="testpapers-filter-form">
        <Input placeholder="Search test papers…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9" data-testid="testpapers-search-input" />
        <SimpleSelect
          value={subjectId}
          onChange={(v) => { setSubjectId(v); setPage(0); }}
          options={[{ value: "ALL", label: "All subjects" }, ...(subjects.data ?? []).map((s) => ({ value: String(s.id), label: s.name }))]}
          testid="testpapers-subject-select"
        />
        <SimpleSelect value={examType} onChange={(v) => { setExamType(v); setPage(0); }} options={[{ value: "ALL", label: "All exam types" }, ...EXAM_OPTIONS]} testid="testpapers-examtype-select" />
        <Button type="submit" data-testid="testpapers-search-button"><Search /> Search</Button>
      </form>
      <Panel title={`Papers${list.data ? ` (${list.data.totalElements})` : ""}`} className="[&>div:last-child]:p-0" testid="testpapers-results">
        {list.isLoading ? <div className="px-4"><Loading /></div> : list.error ? <div className="p-4"><ErrorNote error={list.error} /></div> : !list.data?.items.length ? (
          <Empty text="No test papers found." />
        ) : (
          <div className="divide-y">{list.data.items.map((t) => <TestPaperRow key={t.id} t={t} />)}</div>
        )}
      </Panel>
      {list.data && <Pager page={page} totalPages={list.data.totalPages} onPage={setPage} />}
    </>
  );
}
