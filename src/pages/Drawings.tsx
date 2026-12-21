import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Palette, Plus } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { AuthImage, DeleteButton, Empty, ErrorNote, Loading, PageHeader, Pager } from "@/components/common";
import { refreshData } from "@/components/content";
import { canManage, displayName, useMe } from "@/lib/auth";
import { api, errMsg, qs } from "@/lib/nidofy";
import { fmtAgo } from "@/lib/format";
import type { Drawing, Paged } from "@/lib/types";
import { cn } from "@/lib/utils";

const SCOPES = [{ value: "ALL", label: "All I can see" }, { value: "MINE", label: "Mine" }, { value: "SHARED", label: "Shared" }];

export default function Drawings() {
  const { data: me } = useMe();
  const [scope, setScope] = useState("ALL");
  const [page, setPage] = useState(0);
  const list = useQuery({ queryKey: ["drawings", scope, page], queryFn: () => api.get<Paged<Drawing>>(`/drawings${qs({ scope, page, size: 24 })}`) });

  const remove = async (d: Drawing) => {
    try {
      await api.del(`/drawings/${d.id}`);
      toast.success("Drawing deleted");
      await refreshData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Drawings Gallery"
        crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Drawings" }]}
        actions={<Link to="/canvas" className={buttonVariants()} data-testid="new-drawing-link"><Plus /> New drawing</Link>}
      />
      <div className="mb-4 inline-flex overflow-hidden rounded border bg-white" data-testid="drawings-scope">
        {SCOPES.map((s) => (
          <button key={s.value} type="button" onClick={() => { setScope(s.value); setPage(0); }} className={cn("border-r px-3 py-1.5 text-sm transition-colors last:border-r-0", scope === s.value ? "bg-primary text-white" : "hover:bg-[#f8f9fa]")} data-testid={`drawings-scope-${s.value}`}>
            {s.label}
          </button>
        ))}
      </div>
      {list.isLoading ? <Loading /> : list.error ? <ErrorNote error={list.error} /> : !list.data?.items.length ? <Empty text="No drawings yet. Grab the canvas and doodle!" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.data.items.map((d) => (
            <div key={d.id} className="group animate-rise overflow-hidden rounded-md border bg-white transition-shadow hover:shadow-md" data-testid={`drawing-card-${d.id}`}>
              <Link to={`/canvas/${d.id}`} className="block bg-[#f8f9fa]" data-testid={`drawing-open-${d.id}`}>
                {d.preview ? <AuthImage url={d.preview.url} alt={d.title} className="aspect-[3/2] w-full object-contain" /> : (
                  <div className="grid aspect-[3/2] place-items-center text-muted-foreground"><Palette className="size-8" /></div>
                )}
              </Link>
              <div className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{d.title}</div>
                  <div className="text-xs text-muted-foreground">{displayName(d.owner)} · {fmtAgo(d.updatedAt)}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-semibold", d.visibility === "SHARED" ? "bg-[#d1e7dd] text-[#0f5132]" : "bg-[#e9ecef] text-[#495057]")}>{d.visibility === "SHARED" ? "Shared" : "Private"}</span>
                  {canManage(me, d.owner) && <DeleteButton size="xs" label="" title="Delete this drawing?" onConfirm={() => remove(d)} testid={`delete-drawing-${d.id}`} />}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {list.data && <Pager page={page} totalPages={list.data.totalPages} onPage={setPage} />}
    </>
  );
}
