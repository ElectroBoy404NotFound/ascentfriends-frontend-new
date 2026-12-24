import { placeLabel } from "@/lib/place";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DeleteButton, Empty, ErrorNote, Loading, PageHeader, Panel } from "@/components/common";
import { CategoryBadge, refreshData } from "@/components/content";
import { displayName } from "@/lib/auth";
import { api, errMsg } from "@/lib/nidofy";
import { EXAM_LABELS, fmtAgo } from "@/lib/format";
import type { Drawing, Material, Paged, Subject, TestPaper, UserSummary } from "@/lib/types";

async function remove(path: string, label: string) {
  try {
    await api.del(path);
    toast.success(`${label} deleted`);
    await refreshData();
  } catch (e) {
    toast.error(errMsg(e));
  }
}

type Row = { id: number; to: string; title: string; sub: React.ReactNode; by: UserSummary | null; at: string; del: string; label: string };

function Rows({ q, rows, kind }: { q: { isLoading: boolean; error: unknown }; rows: Row[]; kind: string }) {
  if (q.isLoading) return <div className="px-4"><Loading /></div>;
  if (q.error) return <div className="p-4"><ErrorNote error={q.error} /></div>;
  if (!rows.length) return <Empty text={`No ${kind} yet.`} />;
  return (
    <ul className="divide-y">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#f8f9fa]" data-testid={`admin-${kind}-row-${r.id}`}>
          <Link to={r.to} className="min-w-0 flex-1">
            <div className="truncate font-semibold hover:text-primary">{r.title}</div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">{r.sub} · {displayName(r.by)} · {fmtAgo(r.at)}</div>
          </Link>
          <DeleteButton title={`Delete "${r.title}"?`} description="This cannot be undone." onConfirm={() => remove(r.del, r.label)} testid={`admin-delete-${kind}-${r.id}`} />
        </li>
      ))}
    </ul>
  );
}

export default function AdminContent() {
  const subjects = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const materials = useQuery({ queryKey: ["materials", "admin"], queryFn: () => api.get<Paged<Material>>("/materials?page=0&size=50") });
  const papers = useQuery({ queryKey: ["testpapers", "admin"], queryFn: () => api.get<Paged<TestPaper>>("/testpapers?page=0&size=50") });
  const drawings = useQuery({ queryKey: ["drawings", "admin"], queryFn: () => api.get<Paged<Drawing>>("/drawings?scope=ALL&page=0&size=50") });

  return (
    <>
      <PageHeader title="Manage Content" crumbs={[{ label: "Admin" }, { label: "Content" }]} />
      <p className="-mt-1 mb-4 max-w-3xl text-sm text-muted-foreground">As admin you can delete anything. Deleting a subject removes all its chapters, materials and test papers.</p>
      <Tabs defaultValue="subjects">
        <TabsList>
          <TabsTrigger value="subjects" data-testid="admin-tab-subjects">Subjects ({subjects.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="materials" data-testid="admin-tab-materials">Materials ({materials.data?.totalElements ?? 0})</TabsTrigger>
          <TabsTrigger value="papers" data-testid="admin-tab-testpapers">Test papers ({papers.data?.totalElements ?? 0})</TabsTrigger>
          <TabsTrigger value="drawings" data-testid="admin-tab-drawings">Drawings ({drawings.data?.totalElements ?? 0})</TabsTrigger>
        </TabsList>
        <Panel className="mt-4 [&>div:last-child]:p-0">
          <TabsContent value="subjects">
            <Rows q={subjects} kind="subject" rows={(subjects.data ?? []).map((s) => ({
              id: s.id, to: `/subjects/${s.id}`, title: s.name, sub: `${s.chapterCount} chapters · ${s.testPaperCount} test papers`,
              by: s.createdBy, at: s.createdAt, del: `/subjects/${s.id}`, label: "Subject",
            }))} />
          </TabsContent>
          <TabsContent value="materials">
            <Rows q={materials} kind="material" rows={(materials.data?.items ?? []).map((m) => ({
              id: m.id, to: `/materials/${m.id}`, title: m.title, sub: <><CategoryBadge c={m.category} /> {placeLabel(m)}</>,
              by: m.uploadedBy, at: m.createdAt, del: `/materials/${m.id}`, label: "Material",
            }))} />
          </TabsContent>
          <TabsContent value="papers">
            <Rows q={papers} kind="testpaper" rows={(papers.data?.items ?? []).map((t) => ({
              id: t.id, to: `/test-papers/${t.id}`, title: t.title, sub: `${EXAM_LABELS[t.examType]} · ${t.subjects.map((s) => s.name).join(", ")}`,
              by: t.uploadedBy, at: t.createdAt, del: `/testpapers/${t.id}`, label: "Test paper",
            }))} />
          </TabsContent>
          <TabsContent value="drawings">
            <Rows q={drawings} kind="drawing" rows={(drawings.data?.items ?? []).map((d) => ({
              id: d.id, to: `/canvas/${d.id}`, title: d.title, sub: d.visibility === "SHARED" ? "Shared" : "Private",
              by: d.owner, at: d.updatedAt, del: `/drawings/${d.id}`, label: "Drawing",
            }))} />
          </TabsContent>
        </Panel>
      </Tabs>
    </>
  );
}
