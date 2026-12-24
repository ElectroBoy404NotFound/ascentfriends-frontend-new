import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, FileIcon, Loader2, Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AuthImage, DeleteButton, ErrorNote, Loading, PageHeader, Panel } from "@/components/common";
import { CategoryBadge, DOC_ACCEPT, MaterialDialog, refreshData } from "@/components/content";
import { ImageQueue } from "@/components/ImageQueue";
import { useUploadQueue } from "@/lib/useUploadQueue";
import { canManage, displayName, useMe } from "@/lib/auth";
import { api, downloadFile, errMsg, openFile } from "@/lib/nidofy";
import { fmtDateTime, fmtSize } from "@/lib/format";
import type { FileInfo, Material } from "@/lib/types";

export default function MaterialDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState<FileInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const queue = useUploadQueue({ material: true });
  const q = useQuery({ queryKey: ["material", id], queryFn: () => api.get<Material>(`/materials/${id}`) });

  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <><PageHeader title="Material" /><ErrorNote error={q.error} /></>;
  const m = q.data;
  const mine = canManage(me, m.uploadedBy);
  const images = m.files.filter((f) => f.contentType.startsWith("image/"));
  const docs = m.files.filter((f) => !f.contentType.startsWith("image/"));

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await refreshData();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const closeAdding = () => {
    setAdding(false);
    queue.reset();
  };

  const saveFiles = async () => {
    setBusy(true);
    queue.hold(true);
    try {
      await api.post(`/materials/${m.id}/files`, { fileIds: queue.fileIds });
      toast.success("Files added");
      closeAdding();
      await refreshData();
    } catch (e) {
      queue.hold(false);
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const removeMaterial = async () => {
    try {
      await api.del(`/materials/${m.id}`);
      toast.success("Material deleted");
      await refreshData();
      navigate(`/chapters/${m.chapterId}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader
        title={m.title}
        crumbs={[
          { label: "Subjects", to: "/subjects" },
          ...(m.chapters.length === 1 ? [
            { label: m.subjectName, to: `/subjects/${m.subjectId}` },
            { label: m.chapterTitle, to: `/chapters/${m.chapterId}` },
          ] : []),
          { label: m.title },
        ]}
        actions={mine && (
          <>
            <Button variant="outline" onClick={() => setEditing(true)} data-testid="edit-material-button"><Pencil /> Edit</Button>
            <DeleteButton size="default" title="Delete this material?" description="Its files are removed too." onConfirm={removeMaterial} testid="delete-material-button" />
          </>
        )}
      />
      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground" data-testid="material-meta">
        <CategoryBadge c={m.category} />
        <span>by <b className="text-foreground">{displayName(m.uploadedBy)}</b></span>
        <span>· {fmtDateTime(m.createdAt)}</span>
      </div>
      <div className="mb-5 flex flex-wrap gap-1.5 text-xs" data-testid="material-chapters">
        {m.chapters.map((c) => (
          <Link key={c.id} to={`/chapters/${c.id}`} className="rounded bg-[#e9ecef] px-2 py-1">{c.subjectName}: {c.chapterNumber}. {c.title}</Link>
        ))}
      </div>
      {m.description && <p className="mb-5 max-w-3xl" data-testid="material-description">{m.description}</p>}

      <div className="space-y-6">
        {m.textContent && (
          <Panel title="Content">
            <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed" data-testid="material-text-content">{m.textContent}</div>
          </Panel>
        )}

        <Panel
          title={`Files (${m.files.length})`}
          testid="material-files-panel"
          actions={mine && (
            <>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setAdding(true)} data-testid="add-files-button">
                <Plus /> Add files
              </Button>
            </>
          )}
        >
          {!m.files.length && <p className="text-sm text-muted-foreground">No files attached.</p>}
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((f) => (
                <div key={f.id} className="group relative overflow-hidden rounded border bg-muted">
                  <button type="button" className="block w-full" onClick={() => setViewing(f)} data-testid={`material-image-${f.id}`}>
                    <AuthImage url={f.url} alt={f.name} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  </button>
                  {mine && (
                    <button type="button" onClick={() => act(() => api.del(`/materials/${m.id}/files/${f.id}`), "File removed")} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded bg-black/60 text-white opacity-0 transition-opacity hover:bg-[#dc3545] group-hover:opacity-100" aria-label="Remove file" data-testid={`remove-file-${f.id}`}>
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {docs.length > 0 && (
            <ul className="mt-3 divide-y rounded border">
              {docs.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-3 py-2.5" data-testid={`material-file-${f.id}`}>
                  <FileIcon className="size-5 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{f.name}</div>
                    <div className="text-xs text-muted-foreground">{fmtSize(f.sizeBytes)}</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openFile(f.url).catch((e) => toast.error(errMsg(e)))} data-testid={`open-file-${f.id}`}><ExternalLink /> Open</Button>
                  <Button size="sm" variant="outline" onClick={() => downloadFile(f.url, f.name).catch((e) => toast.error(errMsg(e)))} data-testid={`download-file-${f.id}`}><Download /></Button>
                  {mine && <Button size="sm" variant="ghost" onClick={() => act(() => api.del(`/materials/${m.id}/files/${f.id}`), "File removed")} aria-label="Remove file" data-testid={`remove-file-${f.id}`}><X /></Button>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-5xl" data-testid="image-viewer-dialog">
          <DialogTitle className="truncate pr-8">{viewing?.name}</DialogTitle>
          {viewing && <AuthImage url={viewing.url} alt={viewing.name} className="max-h-[75vh] w-full rounded object-contain" />}
          {viewing && <Button variant="outline" className="justify-self-start" onClick={() => downloadFile(viewing.url, viewing.name)} data-testid="image-viewer-download"><Download /> Download</Button>}
        </DialogContent>
      </Dialog>
      {editing && <MaterialDialog open={editing} onOpenChange={setEditing} chapterId={m.chapterId} subjectId={m.subjectId} initial={m} />}

      <Dialog open={adding} onOpenChange={(o) => !o && !busy && closeAdding()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" data-testid="add-files-dialog">
          <DialogHeader><DialogTitle>Add files</DialogTitle></DialogHeader>
          <ImageQueue queue={queue} accept={DOC_ACCEPT} testid="add-files" />
          <Button className="justify-self-end" disabled={busy || !queue.items.length || !queue.ready} onClick={saveFiles} data-testid="save-files-button">
            {(busy || queue.uploading > 0) && <Loader2 className="animate-spin" />} {queue.uploading ? "Uploading…" : "Save files"}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
