import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel } from "@/components/common";
import { EXAM_OPTIONS, FormRow, SimpleSelect, refreshData } from "@/components/content";
import { ImageQueue } from "@/components/ImageQueue";
import { api, errMsg } from "@/lib/nidofy";
import type { Subject, TestPaper } from "@/lib/types";

export default function TestPaperNew() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const subjects = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const [f, setF] = useState({
    subjectId: params.get("subjectId") ?? "", title: "", examType: "UNIT_TEST", academicYear: "", examDate: "", maxMarks: "", description: "",
  });
  const [paper, setPaper] = useState<File[]>([]);
  const [key, setKey] = useState<File[]>([]);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.subjectId) return toast.error("Pick a subject");
    if (!paper.length && !key.length) return toast.error("Add at least one page image");
    const fd = new FormData();
    fd.append("title", f.title.trim());
    fd.append("examType", f.examType);
    if (f.academicYear) fd.append("academicYear", f.academicYear.trim());
    if (f.examDate) fd.append("examDate", f.examDate);
    if (f.maxMarks) fd.append("maxMarks", f.maxMarks);
    if (f.description) fd.append("description", f.description);
    paper.forEach((p) => fd.append("paperImages", p));
    key.forEach((p) => fd.append("solutionImages", p));
    setPending(true);
    try {
      const t = await api.form<TestPaper>(`/subjects/${f.subjectId}/testpapers`, fd);
      toast.success("Test paper uploaded");
      await refreshData();
      navigate(`/test-papers/${t.id}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <PageHeader title="Upload Test Paper" crumbs={[{ label: "Test papers", to: "/test-papers" }, { label: "Upload" }]} />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]" data-testid="testpaper-upload-form">
        <Panel title="Details">
          <div className="space-y-4">
            <FormRow label="Subject">
              <SimpleSelect
                value={f.subjectId}
                onChange={(v) => setF({ ...f, subjectId: v })}
                options={(subjects.data ?? []).map((s) => ({ value: String(s.id), label: s.name }))}
                placeholder="Choose subject…"
                testid="testpaper-subject-select"
              />
            </FormRow>
            <FormRow label="Title"><Input required maxLength={200} placeholder="Unit Test 2 - Algebra" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-testid="testpaper-title-input" /></FormRow>
            <div className="grid grid-cols-2 gap-3">
              <FormRow label="Exam type"><SimpleSelect value={f.examType} onChange={(v) => setF({ ...f, examType: v })} options={EXAM_OPTIONS} testid="testpaper-examtype-select" /></FormRow>
              <FormRow label="Academic year"><Input placeholder="2025-26" maxLength={20} value={f.academicYear} onChange={(e) => setF({ ...f, academicYear: e.target.value })} data-testid="testpaper-year-input" /></FormRow>
              <FormRow label="Exam date"><Input type="date" value={f.examDate} onChange={(e) => setF({ ...f, examDate: e.target.value })} data-testid="testpaper-date-input" /></FormRow>
              <FormRow label="Max marks"><Input type="number" min={1} value={f.maxMarks} onChange={(e) => setF({ ...f, maxMarks: e.target.value })} data-testid="testpaper-marks-input" /></FormRow>
            </div>
            <FormRow label="Description"><Textarea maxLength={1000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} data-testid="testpaper-description-input" /></FormRow>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title={`Question paper pages (${paper.length})`}>
            <ImageQueue files={paper} onChange={setPaper} testid="paper-images" />
          </Panel>
          <Panel title={`Solution key pages (${key.length})`}>
            <p className="mb-3 text-sm text-muted-foreground">Optional — anyone can add the key later.</p>
            <ImageQueue files={key} onChange={setKey} testid="solution-images" />
          </Panel>
          <Button type="submit" size="lg" disabled={pending} data-testid="testpaper-submit-button">
            {pending ? <Loader2 className="animate-spin" /> : <Upload />} Upload test paper
          </Button>
        </div>
      </form>
    </>
  );
}
