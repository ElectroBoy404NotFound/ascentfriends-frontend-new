import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Loader2, Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthImage, DeleteButton, Empty, ErrorNote, Loading, PageHeader } from "@/components/common";
import { TestPaperEditDialog, refreshData } from "@/components/content";
import { ImageQueue } from "@/components/ImageQueue";
import { canManage, displayName, useMe } from "@/lib/auth";
import { useUploadQueue } from "@/lib/useUploadQueue";
import { api, downloadFile, errMsg } from "@/lib/nidofy";
import { EXAM_LABELS, fmtDate } from "@/lib/format";
import type { PageKind, TestPaper, TestPaperPage } from "@/lib/types";

export default function TestPaperDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<PageKind | null>(null);
  const newPages = useUploadQueue();
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<{ pages: TestPaperPage[]; i: number } | null>(null);
  const q = useQuery({ queryKey: ["testpaper", id], queryFn: () => api.get<TestPaper>(`/testpapers/${id}`) });

  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <><PageHeader title="Test paper" /><ErrorNote error={q.error} /></>;
  const t = q.data;
  const mine = canManage(me, t.uploadedBy);

  const closeAdding = () => {
    setAdding(null);
    newPages.reset();
  };

  const upload = async () => {
    if (!adding || !newPages.items.length || !newPages.ready) return;
    setBusy(true);
    newPages.hold(true);
    try {
      await api.post(`/testpapers/${t.id}/pages`, { kind: adding, fileIds: newPages.fileIds });
      toast.success("Pages added");
      closeAdding();
      await refreshData();
    } catch (e) {
      newPages.hold(false);
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const removePage = async (p: TestPaperPage) => {
    try {
      await api.del(`/testpapers/${t.id}/pages/${p.id}`);
      toast.success("Page removed");
      await refreshData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const removePaper = async () => {
    try {
      await api.del(`/testpapers/${t.id}`);
      toast.success("Test paper deleted");
      await refreshData();
      navigate("/test-papers");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const grid = (pages: TestPaperPage[], kind: PageKind) => (
    <div>
      <div className="mb-3 flex justify-end">
        <Button size="sm" variant="outline" onClick={() => setAdding(kind)} data-testid={`add-pages-${kind.toLowerCase()}`}>
          <Plus /> Add {kind === "SOLUTION_KEY" ? "solution key" : "question"} pages
        </Button>
      </div>
      {!pages.length ? <Empty text={kind === "SOLUTION_KEY" ? "No solution key yet. Got one? Add it!" : "No question pages."} /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pages.map((p, i) => (
            <div key={p.id} className="group relative overflow-hidden rounded border bg-muted">
              <button type="button" className="block w-full" onClick={() => setViewer({ pages, i })} data-testid={`page-thumb-${p.id}`}>
                <AuthImage url={p.file.url} alt={`Page ${p.pageNumber}`} className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
              </button>
              <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 text-xs font-semibold text-white">p{p.pageNumber}</span>
              {mine && (
                <button type="button" onClick={() => removePage(p)} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded bg-black/60 text-white opacity-0 transition-opacity hover:bg-[#dc3545] group-hover:opacity-100" aria-label="Remove page" data-testid={`remove-page-${p.id}`}>
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const cur = viewer ? viewer.pages[viewer.i] : null;

  return (
    <>
      <PageHeader
        title={t.title}
        crumbs={[{ label: "Test papers", to: "/test-papers" }, ...(t.subjects.length === 1 ? [{ label: t.subjectName, to: `/subjects/${t.subjectId}` }] : []), { label: t.title }]}
        actions={mine && (
          <>
            <Button variant="outline" onClick={() => setEditing(true)} data-testid="edit-testpaper-button"><Pencil /> Edit</Button>
            <DeleteButton size="default" title="Delete this test paper?" description="All page images are removed too." onConfirm={removePaper} testid="delete-testpaper-button" />
          </>
        )}
      />
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground" data-testid="testpaper-meta">
        <span className="rounded bg-[#fff3cd] px-2 py-0.5 text-xs font-semibold text-[#664d03]">{EXAM_LABELS[t.examType]}</span>
        {t.academicYear && <span className="rounded bg-[#e9ecef] px-2 py-0.5 text-xs font-semibold text-[#495057]">{t.academicYear}</span>}
        {t.examDate && <span>· {fmtDate(t.examDate)}</span>}
        {t.maxMarks && <span>· {t.maxMarks} marks</span>}
        <span>· by <b className="text-foreground">{displayName(t.uploadedBy)}</b></span>
      </div>
      {t.description && <p className="mb-5 max-w-3xl">{t.description}</p>}
      <div className="mb-5 space-y-2 text-sm" data-testid="testpaper-coverage">
        {t.subjects.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-1.5">
            <Link to={`/subjects/${s.id}`} className="font-semibold text-primary">{s.name}</Link>
            {t.chapters.filter((c) => c.subjectId === s.id).map((c) => (
              <Link key={c.id} to={`/chapters/${c.id}`} className="rounded bg-[#e9ecef] px-2 py-0.5 text-xs">{c.chapterNumber}. {c.title}</Link>
            ))}
          </div>
        ))}
      </div>

      <Tabs defaultValue="paper">
        <TabsList>
          <TabsTrigger value="paper" data-testid="tab-question-paper">Question paper ({t.questionPaperPages.length})</TabsTrigger>
          <TabsTrigger value="key" data-testid="tab-solution-key">Solution key ({t.solutionKeyPages.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="paper" className="mt-4">{grid(t.questionPaperPages, "QUESTION_PAPER")}</TabsContent>
        <TabsContent value="key" className="mt-4">{grid(t.solutionKeyPages, "SOLUTION_KEY")}</TabsContent>
      </Tabs>

      <Dialog open={!!adding} onOpenChange={(o) => !o && !busy && closeAdding()}>
        <DialogContent className="sm:max-w-2xl" data-testid="add-pages-dialog">
          <DialogHeader><DialogTitle>Add {adding === "SOLUTION_KEY" ? "solution key" : "question paper"} pages</DialogTitle></DialogHeader>
          <ImageQueue queue={newPages} testid="new-pages" />
          <DialogFooter>
            <Button onClick={upload} disabled={busy || !newPages.items.length || !newPages.ready} data-testid="add-pages-submit-button">
              {busy && <Loader2 className="animate-spin" />} {newPages.uploading ? "Uploading…" : `Save ${newPages.items.length || ""} page${newPages.items.length === 1 ? "" : "s"}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewer} onOpenChange={(o) => !o && setViewer(null)}>
        <DialogContent className="sm:max-w-5xl" data-testid="page-viewer-dialog">
          {viewer && cur && (
            <>
              <DialogTitle>Page {cur.pageNumber} of {viewer.pages.length}</DialogTitle>
              <AuthImage url={cur.file.url} alt={`Page ${cur.pageNumber}`} className="max-h-[72vh] w-full rounded object-contain" testid="page-viewer-image" />
              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={() => downloadFile(cur.file.url, cur.file.name)} data-testid="page-viewer-download"><Download /> Download</Button>
                <div className="flex gap-2">
                  <Button variant="outline" size="icon" disabled={viewer.i === 0} onClick={() => setViewer({ ...viewer, i: viewer.i - 1 })} data-testid="page-viewer-prev" aria-label="Previous"><ChevronLeft /></Button>
                  <Button variant="outline" size="icon" disabled={viewer.i >= viewer.pages.length - 1} onClick={() => setViewer({ ...viewer, i: viewer.i + 1 })} data-testid="page-viewer-next" aria-label="Next"><ChevronRight /></Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      {editing && <TestPaperEditDialog open={editing} onOpenChange={setEditing} paper={t} />}
    </>
  );
}
