import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Eraser, Loader2, Pencil, Save, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorNote, Loading, PageHeader } from "@/components/common";
import { SimpleSelect, refreshData } from "@/components/content";
import { canManage, displayName, useMe } from "@/lib/auth";
import { api, errMsg } from "@/lib/nidofy";
import type { Drawing } from "@/lib/types";
import { cn } from "@/lib/utils";

type Stroke = { color: string; width: number; erase: boolean; points: [number, number][] };
const W = 1200;
const H = 800;
const COLORS = ["#1f2937", "#dc3545", "#fd7e14", "#ffc107", "#198754", "#0dcaf0", "#0d6efd", "#6f42c1", "#d63384", "#ffffff"];
const SIZES = [2, 4, 8, 16];

function paint(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of strokes) {
    if (!s.points.length) continue;
    ctx.strokeStyle = s.erase ? "#ffffff" : s.color;
    ctx.lineWidth = s.erase ? s.width * 3 : s.width;
    ctx.beginPath();
    ctx.moveTo(s.points[0][0], s.points[0][1]);
    if (s.points.length === 1) ctx.lineTo(s.points[0][0] + 0.1, s.points[0][1]);
    for (const [x, y] of s.points.slice(1)) ctx.lineTo(x, y);
    ctx.stroke();
  }
}

function parseStrokes(data: string | null): Stroke[] {
  try {
    const d = JSON.parse(data ?? "{}") as { strokes?: Stroke[] };
    return Array.isArray(d.strokes) ? d.strokes : [];
  } catch {
    return [];
  }
}

export default function Canvas() {
  const id = useParams().id;
  const editingId = id ? Number(id) : null;
  const { data: me } = useMe();
  const navigate = useNavigate();
  const loaded = useQuery({ queryKey: ["drawing", editingId], queryFn: () => api.get<Drawing>(`/drawings/${editingId}`), enabled: editingId !== null });
  if (editingId !== null && loaded.isLoading) return <Loading />;
  if (editingId !== null && (loaded.error || !loaded.data)) return <><PageHeader title="Drawing" /><ErrorNote error={loaded.error} /></>;
  const d = loaded.data;
  return <Board key={d?.id ?? "new"} drawing={d} readOnly={!!d && !canManage(me, d.owner)} onSaved={(nid) => navigate(`/canvas/${nid}`, { replace: true })} />;
}

function Board({ drawing, readOnly, onSaved }: { drawing?: Drawing; readOnly: boolean; onSaved: (id: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>(parseStrokes(drawing?.canvasData ?? null));
  const current = useRef<Stroke | null>(null);
  const [count, setCount] = useState(strokesRef.current.length);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(4);
  const [erase, setErase] = useState(false);
  const [title, setTitle] = useState(drawing?.title ?? "");
  const [visibility, setVisibility] = useState<string>(drawing?.visibility ?? "PRIVATE");
  const [saving, setSaving] = useState(false);

  const redraw = useCallback(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) paint(ctx, current.current ? [...strokesRef.current, current.current] : strokesRef.current);
  }, []);
  useEffect(redraw, [redraw]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    current.current = { color, width: size, erase, points: [pos(e)] };
    redraw();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!current.current) return;
    current.current.points.push(pos(e));
    redraw();
  };
  const up = () => {
    if (!current.current) return;
    strokesRef.current = [...strokesRef.current, current.current];
    current.current = null;
    setCount(strokesRef.current.length);
    redraw();
  };

  const undo = () => {
    strokesRef.current = strokesRef.current.slice(0, -1);
    setCount(strokesRef.current.length);
    redraw();
  };
  const clear = () => {
    strokesRef.current = [];
    setCount(0);
    redraw();
  };

  const save = async () => {
    if (!title.trim()) return toast.error("Give your drawing a title");
    if (!strokesRef.current.length) return toast.error("Draw something first");
    const body = {
      title: title.trim(),
      canvasData: JSON.stringify({ strokes: strokesRef.current }),
      width: W,
      height: H,
      visibility,
      previewImage: ref.current?.toDataURL("image/png"),
    };
    setSaving(true);
    try {
      const res = drawing ? await api.put<Drawing>(`/drawings/${drawing.id}`, body) : await api.post<Drawing>("/drawings", body);
      toast.success("Drawing saved");
      await refreshData();
      if (!drawing) onSaved(res.id);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={drawing ? drawing.title : "Drawing Canvas"}
        crumbs={[{ label: "Drawings", to: "/drawings" }, { label: drawing ? "Edit" : "New" }]}
      />
      {readOnly && (
        <div className="mb-4 rounded border border-[#b6d4fe] bg-[#cfe2ff] px-4 py-2.5 text-sm text-[#084298]" data-testid="canvas-readonly-note">
          Shared by {displayName(drawing?.owner)} — view only.
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[1fr_260px]">
        <div className="overflow-hidden rounded-md border bg-white shadow-sm">
          <canvas
            ref={ref}
            width={W}
            height={H}
            className={cn("block aspect-[3/2] w-full touch-none", readOnly ? "cursor-default" : "cursor-crosshair")}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerLeave={up}
            data-testid="drawing-canvas"
          />
        </div>
        {!readOnly && (
          <aside className="space-y-4 rounded-md border bg-white p-4" data-testid="canvas-toolbar">
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Title</span>
              <Input value={title} maxLength={200} placeholder="My doodle" onChange={(e) => setTitle(e.target.value)} data-testid="drawing-title-input" />
            </div>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Colour</span>
              <div className="grid grid-cols-5 gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => { setColor(c); setErase(false); }}
                    className={cn("size-8 rounded-full border transition-transform hover:scale-110", color === c && !erase && "ring-2 ring-primary ring-offset-2")}
                    style={{ background: c }}
                    aria-label={`Colour ${c}`}
                    data-testid={`canvas-color-${c.slice(1)}`}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Brush size</span>
              <div className="flex gap-2">
                {SIZES.map((s) => (
                  <button key={s} type="button" onClick={() => setSize(s)} className={cn("grid size-9 place-items-center rounded border transition-colors", size === s ? "border-primary bg-[#e7f1ff]" : "hover:bg-[#f8f9fa]")} data-testid={`canvas-size-${s}`} aria-label={`Size ${s}`}>
                    <span className="rounded-full bg-foreground" style={{ width: Math.min(s, 18), height: Math.min(s, 18) }} />
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant={erase ? "outline" : "default"} onClick={() => setErase(false)} data-testid="canvas-pen-button"><Pencil /> Pen</Button>
              <Button variant={erase ? "default" : "outline"} onClick={() => setErase(true)} data-testid="canvas-eraser-button"><Eraser /> Eraser</Button>
              <Button variant="outline" onClick={undo} disabled={!count} data-testid="canvas-undo-button"><Undo2 /> Undo</Button>
              <Button variant="outline" onClick={clear} disabled={!count} data-testid="canvas-clear-button"><Trash2 /> Clear</Button>
            </div>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Visibility</span>
              <SimpleSelect value={visibility} onChange={setVisibility} options={[{ value: "PRIVATE", label: "Private (only me)" }, { value: "SHARED", label: "Shared with everyone" }]} testid="drawing-visibility-select" />
            </div>
            <Button className="w-full" onClick={save} disabled={saving} data-testid="drawing-save-button">
              {saving ? <Loader2 className="animate-spin" /> : <Save />} {drawing ? "Save changes" : "Save drawing"}
            </Button>
            <p className="text-xs text-muted-foreground" data-testid="canvas-stroke-count">{count} stroke{count === 1 ? "" : "s"}</p>
          </aside>
        )}
      </div>
    </>
  );
}
