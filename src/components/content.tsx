import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2, Paperclip, Type } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CoveragePicker, coverageBody, type Coverage } from "@/components/CoveragePicker";
import { displayName } from "@/lib/auth";
import { placeLabel } from "@/lib/place";
import { useUploadQueue } from "@/lib/useUploadQueue";
import { ImageQueue } from "@/components/ImageQueue";
import { api, errMsg } from "@/lib/nidofy";
import { queryClient } from "@/lib/queryClient";
import { CATEGORY_LABELS, CATEGORY_STYLES, EXAM_LABELS, fmtAgo } from "@/lib/format";
import type { Chapter, Material, MaterialCategory, Subject, TestPaper } from "@/lib/types";
import { cn } from "@/lib/utils";

/** After any write, refetch everything except cached file blobs. */
export const refreshData = () => queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "file" });

export const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABELS) as MaterialCategory[]).map((v) => ({ value: v, label: CATEGORY_LABELS[v] }));
export const EXAM_OPTIONS = (Object.keys(EXAM_LABELS) as (keyof typeof EXAM_LABELS)[]).map((v) => ({ value: v, label: EXAM_LABELS[v] }));

export function SimpleSelect({ value, onChange, options, testid, className, placeholder = "Select…" }: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; testid: string; className?: string; placeholder?: string;
}) {
  const labels: Record<string, string> = Object.fromEntries(options.map((o) => [o.value, o.label]));
  return (
    <Select value={value} onValueChange={(v: string) => onChange(v)}>
      <SelectTrigger className={cn("h-9 w-full bg-white", className)} data-testid={testid}>
        <SelectValue>{(v: unknown) => labels[v as string] ?? placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} data-testid={`${testid}-option-${o.value}`}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FormRow({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function useSubmit(onDone: () => void) {
  const [pending, setPending] = useState(false);
  const run = async (fn: () => Promise<unknown>, success: string) => {
    setPending(true);
    try {
      await fn();
      toast.success(success);
      await refreshData();
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setPending(false);
    }
  };
  return { pending, run };
}

export function SubjectDialog({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: Subject }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const { pending, run } = useSubmit(() => onOpenChange(false));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = { name: name.trim(), description: description.trim() || null };
    void run(() => (initial ? api.put(`/subjects/${initial.id}`, body) : api.post("/subjects", body)), initial ? "Subject updated" : "Subject created");
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="subject-dialog">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{initial ? "Edit subject" : "New subject"}</DialogTitle></DialogHeader>
          <FormRow label="Name"><Input required value={name} onChange={(e) => setName(e.target.value)} data-testid="subject-name-input" /></FormRow>
          <FormRow label="Description (optional)"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} data-testid="subject-description-input" /></FormRow>
          <DialogFooter>
            <Button type="submit" disabled={pending || !name.trim()} data-testid="subject-save-button">{pending && <Loader2 className="animate-spin" />} Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ChapterDialog({ open, onOpenChange, subjectId, initial }: {
  open: boolean; onOpenChange: (o: boolean) => void; subjectId: number; initial?: Chapter;
}) {
  const [num, setNum] = useState(initial ? String(initial.chapterNumber) : "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const { pending, run } = useSubmit(() => onOpenChange(false));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = { chapterNumber: num ? Number(num) : null, title: title.trim(), description: description.trim() || null };
    void run(() => (initial ? api.put(`/chapters/${initial.id}`, body) : api.post(`/subjects/${subjectId}/chapters`, body)), initial ? "Chapter updated" : "Chapter added");
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="chapter-dialog">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{initial ? "Edit chapter" : "Add chapter"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-[110px_1fr] gap-3">
            <FormRow label="Number"><Input type="number" min={1} placeholder="auto" value={num} onChange={(e) => setNum(e.target.value)} data-testid="chapter-number-input" /></FormRow>
            <FormRow label="Title"><Input required value={title} onChange={(e) => setTitle(e.target.value)} data-testid="chapter-title-input" /></FormRow>
          </div>
          <FormRow label="Description (optional)"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} data-testid="chapter-description-input" /></FormRow>
          <DialogFooter>
            <Button type="submit" disabled={pending || !title.trim()} data-testid="chapter-save-button">{pending && <Loader2 className="animate-spin" />} Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const DOC_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.md,.csv,.doc,.docx,.ppt,.pptx,.xls,.xlsx";

export function MaterialDialog({ open, onOpenChange, chapterId, subjectId, initial }: {
  open: boolean; onOpenChange: (o: boolean) => void; chapterId: number; subjectId: number; initial?: Material;
}) {
  const startCoverage = (): Coverage => {
    if (!initial) return { [subjectId]: [chapterId] };
    const c: Coverage = {};
    initial.chapters.forEach((x) => (c[x.subjectId] ??= []).push(x.id));
    return c;
  };
  const [coverage, setCoverage] = useState<Coverage>(startCoverage);
  const queue = useUploadQueue({ material: true });
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState<string>(initial?.category ?? "NOTES");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [text, setText] = useState(initial?.textContent ?? "");
  const { pending, run } = useSubmit(() => {
    onOpenChange(false);
    if (!initial) {
      setTitle(""); setDescription(""); setText(""); setCoverage(startCoverage()); queue.reset();
    }
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!initial && !queue.items.length && !text.trim()) {
      toast.error("Add at least one file or some text.");
      return;
    }
    if (Object.values(coverage).some((ids) => !ids.length) || !Object.keys(coverage).length) {
      toast.error("Pick a chapter in each ticked subject, or untick it.");
      return;
    }
    const chapterIds = Object.values(coverage).flat();
    if (initial) {
      void run(() => api.put(`/materials/${initial.id}`, { title: title.trim(), description: description.trim() || null, textContent: text || null, category, chapterIds }), "Material updated");
      return;
    }
    if (!queue.ready) {
      toast.error("Wait for uploads to finish, and retry or remove failed ones.");
      return;
    }
    queue.hold(true);
    void run(async () => {
      try {
        await api.post(`/chapters/${chapterIds[0]}/materials`, {
          title: title.trim(), category, description: description.trim() || null, textContent: text.trim() ? text : null,
          fileIds: queue.fileIds, chapterIds,
        });
      } catch (err) {
        queue.hold(false);
        throw err;
      }
    }, "Uploaded. Thanks for sharing!");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" data-testid="material-dialog">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{initial ? "Edit material" : "Upload material"}</DialogTitle>
            {!initial && <DialogDescription>Attach files (images, PDFs, docs; up to 100) and/or type the content.</DialogDescription>}
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <FormRow label="Title"><Input required value={title} onChange={(e) => setTitle(e.target.value)} data-testid="material-title-input" /></FormRow>
            <FormRow label="Category"><SimpleSelect value={category} onChange={setCategory} options={CATEGORY_OPTIONS} testid="material-category-select" /></FormRow>
          </div>
          <FormRow label="Short description (optional)"><Input value={description} onChange={(e) => setDescription(e.target.value)} data-testid="material-description-input" /></FormRow>
          <FormRow label="Text content (optional)">
            <Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type notes or the worked sum here…" className="font-mono text-[13px]" data-testid="material-text-input" />
          </FormRow>
          {!initial && (
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Files</p>
              <ImageQueue queue={queue} accept={DOC_ACCEPT} testid="material-files" />
              <p className="text-xs text-muted-foreground">Max 15 MB per image, 25 MB per document.</p>
            </div>
          )}
          <CoveragePicker value={coverage} onChange={setCoverage} testid="material-coverage" />
          <DialogFooter>
            <Button type="submit" disabled={pending || !title.trim() || queue.uploading > 0 || queue.failed > 0} data-testid="material-save-button">{pending && <Loader2 className="animate-spin" />} {initial ? "Save" : queue.uploading > 0 ? `Uploading ${queue.uploading}…` : "Submit"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TestPaperEditDialog({ open, onOpenChange, paper }: { open: boolean; onOpenChange: (o: boolean) => void; paper: TestPaper }) {
  const [f, setF] = useState({
    title: paper.title, examType: paper.examType as string, academicYear: paper.academicYear ?? "", examDate: paper.examDate ?? "",
    maxMarks: paper.maxMarks ? String(paper.maxMarks) : "", description: paper.description ?? "",
  });
  const [coverage, setCoverage] = useState<Coverage>(() =>
    Object.fromEntries(paper.subjects.map((s) => [s.id, paper.chapters.filter((c) => c.subjectId === s.id).map((c) => c.id)])),
  );
  const { pending, run } = useSubmit(() => onOpenChange(false));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!Object.keys(coverage).length) return void toast.error("Pick at least one subject");
    void run(() => api.put(`/testpapers/${paper.id}`, {
      ...coverageBody(coverage),
      title: f.title.trim(), examType: f.examType, academicYear: f.academicYear || null, examDate: f.examDate || null,
      maxMarks: f.maxMarks ? Number(f.maxMarks) : null, description: f.description || null,
    }), "Test paper updated");
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto" data-testid="testpaper-edit-dialog">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>Edit test paper</DialogTitle></DialogHeader>
          <CoveragePicker value={coverage} onChange={setCoverage} testid="testpaper-edit-coverage" />
          <FormRow label="Title"><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-testid="testpaper-edit-title-input" /></FormRow>
          <div className="grid grid-cols-2 gap-3">
            <FormRow label="Exam type"><SimpleSelect value={f.examType} onChange={(v) => setF({ ...f, examType: v })} options={EXAM_OPTIONS} testid="testpaper-edit-examtype-select" /></FormRow>
            <FormRow label="Academic year"><Input placeholder="2025-26" value={f.academicYear} onChange={(e) => setF({ ...f, academicYear: e.target.value })} data-testid="testpaper-edit-year-input" /></FormRow>
            <FormRow label="Exam date"><Input type="date" value={f.examDate} onChange={(e) => setF({ ...f, examDate: e.target.value })} data-testid="testpaper-edit-date-input" /></FormRow>
            <FormRow label="Max marks"><Input type="number" min={0} value={f.maxMarks} onChange={(e) => setF({ ...f, maxMarks: e.target.value })} data-testid="testpaper-edit-marks-input" /></FormRow>
          </div>
          <FormRow label="Description"><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} data-testid="testpaper-edit-description-input" /></FormRow>
          <DialogFooter><Button type="submit" disabled={pending} data-testid="testpaper-edit-save-button">{pending && <Loader2 className="animate-spin" />} Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CategoryBadge({ c }: { c: MaterialCategory }) {
  return <span className={cn("rounded px-2 py-0.5 text-[11px] font-semibold", CATEGORY_STYLES[c])}>{CATEGORY_LABELS[c]}</span>;
}

export function MaterialRow({ m, showPlace = true }: { m: Material; showPlace?: boolean }) {
  return (
    <Link to={`/materials/${m.id}`} className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[#f8f9fa]" data-testid={`material-row-${m.id}`}>
      <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded bg-[#e7f1ff] text-primary">
        {m.files.length ? <Paperclip className="size-4" /> : <Type className="size-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold group-hover:text-primary">{m.title}</span>
          <CategoryBadge c={m.category} />
        </div>
        {m.description && <div className="truncate text-sm text-muted-foreground">{m.description}</div>}
        <div className="mt-0.5 text-xs text-muted-foreground">
          {showPlace && <>{placeLabel(m)} · </>}
          {m.files.length} file{m.files.length === 1 ? "" : "s"}{m.hasText ? " + text" : ""} · by {displayName(m.uploadedBy)} · {fmtAgo(m.createdAt)}
        </div>
      </div>
    </Link>
  );
}

export function TestPaperRow({ t }: { t: TestPaper }) {
  return (
    <Link to={`/test-papers/${t.id}`} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#f8f9fa]" data-testid={`testpaper-row-${t.id}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold group-hover:text-primary">{t.title}</span>
          <span className="rounded bg-[#fff3cd] px-2 py-0.5 text-[11px] font-semibold text-[#664d03]">{EXAM_LABELS[t.examType]}</span>
          {t.academicYear && <span className="rounded bg-[#e9ecef] px-2 py-0.5 text-[11px] font-semibold text-[#495057]">{t.academicYear}</span>}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {t.subjects.map((s) => s.name).join(", ")}{t.chapters.length ? ` · ${t.chapters.length} chapter${t.chapters.length === 1 ? "" : "s"}` : ""}{t.maxMarks ? ` · ${t.maxMarks} marks` : ""} · by {displayName(t.uploadedBy)} · {fmtAgo(t.createdAt)}
        </div>
      </div>
      <div className="flex shrink-0 gap-1.5 text-xs">
        <span className="rounded border px-2 py-1" title="Question paper pages">Q · {t.questionPaperPages?.length ?? 0}</span>
        <span className={cn("rounded border px-2 py-1", (t.solutionKeyPages?.length ?? 0) > 0 ? "border-[#a3cfbb] bg-[#d1e7dd] text-[#0f5132]" : "text-muted-foreground")} title="Solution key pages">
          Key · {t.solutionKeyPages?.length ?? 0}
        </span>
      </div>
    </Link>
  );
}
