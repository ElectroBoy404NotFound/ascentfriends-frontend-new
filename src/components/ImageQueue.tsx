import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

/** In-browser camera: live preview, snap as many pages as needed. */
export function CameraDialog({ open, onOpenChange, onCapture, testid }: {
  open: boolean; onOpenChange: (o: boolean) => void; onCapture: (f: File) => void; testid: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState(false);
  const [facing, setFacing] = useState<"environment" | "user">("environment");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);
    setReady(false);
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        streamRef.current = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play().catch(() => undefined);
        }
        setReady(true);
      })
      .catch(() => setError("Camera not available. Allow camera access, or use 'Choose images' instead."));
    if (!navigator.mediaDevices) setError("This browser can't open the camera here. Use 'Choose images' instead.");
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open, facing]);

  useEffect(() => {
    if (open) setCount(0);
  }, [open]);

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (!b) return;
        onCapture(new File([b], `photo-${Date.now()}.jpg`, { type: "image/jpeg" }));
        setCount((n) => n + 1);
        setFlash(true);
        setTimeout(() => setFlash(false), 150);
      },
      "image/jpeg",
      0.9,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl" data-testid={`${testid}-dialog`}>
        <DialogHeader>
          <DialogTitle>Take photos</DialogTitle>
          <DialogDescription>Hold the page flat and well lit. Every snap is added as the next page.</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-video overflow-hidden rounded bg-black">
          {error ? (
            <div className="grid h-full place-items-center p-6 text-center text-sm text-white/80" data-testid={`${testid}-error`}>{error}</div>
          ) : (
            <video ref={videoRef} playsInline muted className="h-full w-full object-contain" data-testid={`${testid}-video`} />
          )}
          {!ready && !error && <Loader2 className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" />}
          {flash && <div className="absolute inset-0 bg-white/70" />}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground" data-testid={`${testid}-count`}>{count} photo{count === 1 ? "" : "s"} taken</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))} data-testid={`${testid}-flip-button`}>
              Flip camera
            </Button>
            <Button onClick={snap} disabled={!ready} data-testid={`${testid}-snap-button`}>
              <Camera /> Snap
            </Button>
            <Button variant="secondary" onClick={() => onOpenChange(false)} data-testid={`${testid}-done-button`}>Done</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Ordered list of image pages from the file picker and/or camera. Order = page order. */
export function ImageQueue({ files, onChange, testid }: { files: File[]; onChange: (f: File[]) => void; testid: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cam, setCam] = useState(false);
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p)), [previews]);

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= files.length) return;
    const next = [...files];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div data-testid={testid}>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => inputRef.current?.click()} data-testid={`${testid}-choose-button`}>
          <ImagePlus /> Choose images
        </Button>
        <Button type="button" variant="outline" onClick={() => setCam(true)} data-testid={`${testid}-camera-button`}>
          <Camera /> Take photo
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          multiple
          className="hidden"
          data-testid={`${testid}-file-input`}
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            if (picked.length) onChange([...files, ...picked]);
            e.target.value = "";
          }}
        />
      </div>
      {files.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {files.map((f, i) => (
            <div key={previews[i]} className="group relative animate-pop overflow-hidden rounded border bg-muted" data-testid={`${testid}-item-${i}`}>
              <img src={previews[i]} alt={f.name} className="aspect-[3/4] w-full object-cover" />
              <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 text-[11px] font-semibold text-white">p{i + 1}</span>
              <button type="button" onClick={() => onChange(files.filter((_, k) => k !== i))} className="absolute right-1 top-1 grid size-6 place-items-center rounded bg-black/70 text-white transition-colors hover:bg-[#dc3545]" data-testid={`${testid}-remove-${i}`} aria-label="Remove">
                <X className="size-3.5" />
              </button>
              <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-0 transition-opacity group-hover:opacity-100">
                <button type="button" onClick={() => move(i, -1)} className="grid size-6 place-items-center rounded bg-white/90" aria-label="Move left"><ArrowLeft className="size-3.5" /></button>
                <button type="button" onClick={() => move(i, 1)} className="grid size-6 place-items-center rounded bg-white/90" aria-label="Move right"><ArrowRight className="size-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <CameraDialog
        open={cam}
        onOpenChange={setCam}
        onCapture={(f) => {
          // several quick snaps must append to the latest list, not the render-time one
          const next = [...filesRef.current, f];
          filesRef.current = next;
          onChange(next);
        }}
        testid={`${testid}-camera`}
      />
    </div>
  );
}
