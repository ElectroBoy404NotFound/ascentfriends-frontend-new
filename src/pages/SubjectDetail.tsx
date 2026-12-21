import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DeleteButton, Empty, ErrorNote, Loading, PageHeader, Panel } from "@/components/common";
import { ChapterDialog, SubjectDialog, TestPaperRow, refreshData } from "@/components/content";
import { canManage, displayName, useMe } from "@/lib/auth";
import { api, errMsg } from "@/lib/nidofy";
import type { Chapter, Paged, Subject, TestPaper } from "@/lib/types";

export default function SubjectDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [editing, setEditing] = useState(false);
  const [chapterDialog, setChapterDialog] = useState<{ initial?: Chapter } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const subject = useQuery({ queryKey: ["subject", id], queryFn: () => api.get<Subject>(`/subjects/${id}`) });
  const papers = useQuery({ queryKey: ["subject-testpapers", id], queryFn: () => api.get<Paged<TestPaper>>(`/subjects/${id}/testpapers?page=0&size=50`) });

  if (subject.isLoading) return <Loading />;
  if (subject.error || !subject.data) return <><PageHeader title="Subject" /><ErrorNote error={subject.error} /></>;
  const s = subject.data;
  const chapters = [...(s.chapters ?? [])].sort((a, b) => a.chapterNumber - b.chapterNumber);
  const mine = canManage(me, s.createdBy);

  const removeSubject = async () => {
    setDeleting(true);
    try {
      await api.del(`/subjects/${s.id}`);
      toast.success("Subject deleted");
      await refreshData();
      navigate("/subjects");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setDeleting(false);
    }
  };

  const removeChapter = async (c: Chapter) => {
    try {
      await api.del(`/chapters/${c.id}`);
      toast.success("Chapter deleted");
      await refreshData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader
        title={s.name}
        crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Subjects", to: "/subjects" }, { label: s.name }]}
        actions={mine && (
          <>
            <Button variant="outline" onClick={() => setEditing(true)} data-testid="edit-subject-button"><Pencil /> Edit</Button>
            <DeleteButton
              size="default"
              title={`Delete ${s.name}?`}
              description={me?.admin ? "As admin this deletes every chapter, material and test paper inside it." : "Only possible while the subject is empty."}
              onConfirm={removeSubject}
              pending={deleting}
              testid="delete-subject-button"
            />
          </>
        )}
      />
      {s.description && <p className="-mt-1 mb-4 max-w-3xl text-muted-foreground" data-testid="subject-description">{s.description}</p>}

      <Tabs defaultValue="chapters">
        <TabsList>
          <TabsTrigger value="chapters" data-testid="subject-tab-chapters">Chapters ({chapters.length})</TabsTrigger>
          <TabsTrigger value="papers" data-testid="subject-tab-testpapers">Test papers ({s.testPaperCount})</TabsTrigger>
        </TabsList>

        <TabsContent value="chapters" className="mt-4">
          <Panel
            title="Chapters"
            actions={<Button size="sm" onClick={() => setChapterDialog({})} data-testid="add-chapter-button"><Plus /> Add chapter</Button>}
            className="[&>div:last-child]:p-0"
          >
            {!chapters.length ? <Empty text="No chapters yet. Add one to start uploading notes." /> : (
              <ul className="divide-y">
                {chapters.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3" data-testid={`chapter-row-${c.id}`}>
                    <span className="grid size-9 shrink-0 place-items-center rounded bg-nav font-mono text-sm font-bold text-white">{c.chapterNumber}</span>
                    <Link to={`/chapters/${c.id}`} className="group min-w-0 flex-1" data-testid={`chapter-link-${c.id}`}>
                      <div className="font-semibold group-hover:text-primary">{c.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {c.materialCount} material{c.materialCount === 1 ? "" : "s"} · added by {displayName(c.createdBy)}{c.description ? ` · ${c.description}` : ""}
                      </div>
                    </Link>
                    {canManage(me, c.createdBy) && (
                      <div className="flex gap-1.5">
                        <Button variant="ghost" size="icon-sm" onClick={() => setChapterDialog({ initial: c })} data-testid={`edit-chapter-${c.id}`} aria-label="Edit chapter"><Pencil /></Button>
                        <DeleteButton size="xs" title={`Delete chapter ${c.chapterNumber}?`} description={me?.admin ? "Its materials are deleted too." : "Only possible while it has no materials."} onConfirm={() => removeChapter(c)} testid={`delete-chapter-${c.id}`} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="papers" className="mt-4">
          <Panel
            title="Test papers"
            actions={<Link to={`/test-papers/new?subjectId=${s.id}`} className={buttonVariants({ size: "sm" })} data-testid="subject-upload-testpaper-link"><Upload /> Upload test paper</Link>}
            className="[&>div:last-child]:p-0"
          >
            {papers.isLoading ? <Loading /> : !papers.data?.items.length ? <Empty text="No test papers for this subject yet." /> : (
              <div className="divide-y">{papers.data.items.map((t) => <TestPaperRow key={t.id} t={t} />)}</div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      {editing && <SubjectDialog open={editing} onOpenChange={setEditing} initial={s} />}
      {chapterDialog && <ChapterDialog open onOpenChange={(o) => !o && setChapterDialog(null)} subjectId={s.id} initial={chapterDialog.initial} />}
    </>
  );
}
