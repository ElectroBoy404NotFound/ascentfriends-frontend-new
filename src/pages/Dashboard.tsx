import { placeLabel } from "@/lib/place";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clock, FileText, Palette, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Empty, Loading, PageHeader, Panel, PendingVerification, StatCard } from "@/components/common";
import { canSeeContent, displayName, useMe } from "@/lib/auth";
import { api } from "@/lib/nidofy";
import { CATEGORY_LABELS, CATEGORY_STYLES, actionTone, fmtAgo } from "@/lib/format";
import type { AuditEntry, Drawing, Material, Paged, Subject, TestPaper, User } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { data: me, isLoading } = useMe();
  const name = me ? displayName(me) : "";
  const crumbs = [{ label: <>Welcome <b className="text-[#212529]" data-testid="dashboard-welcome-name">{name}</b>!</> }];

  if (isLoading) return <Loading />;
  if (me && !canSeeContent(me)) {
    return (
      <>
        <PageHeader title="Dashboard" crumbs={crumbs} />
        <PendingVerification me={me} />
      </>
    );
  }
  return (
    <>
      <PageHeader title="Dashboard" crumbs={crumbs} />
      {me && <DashboardBody me={me} />}
    </>
  );
}

function DashboardBody({ me }: { me: User }) {
  const subjects = useQuery({ queryKey: ["subjects"], queryFn: () => api.get<Subject[]>("/subjects") });
  const materials = useQuery({ queryKey: ["materials", "recent"], queryFn: () => api.get<Paged<Material>>("/materials?page=0&size=6") });
  const papers = useQuery({ queryKey: ["testpapers", "count"], queryFn: () => api.get<Paged<TestPaper>>("/testpapers?page=0&size=1") });
  const drawings = useQuery({ queryKey: ["drawings", "count"], queryFn: () => api.get<Paged<Drawing>>("/drawings?page=0&size=1") });
  const activity = useQuery({ queryKey: ["audit", "me", "recent"], queryFn: () => api.get<Paged<AuditEntry>>("/audit/me?page=0&size=6") });
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => api.get<User[]>("/admin/users/list"), enabled: me.admin });
  const pending = users.data?.filter((u) => !u.verified && !u.admin) ?? [];
  const n = (v: number | undefined) => (v === undefined ? "–" : v);

  return (
    <div className="space-y-6">
      {me.admin && pending.length > 0 && (
        <Link to="/admin/users" className="flex animate-rise items-center gap-3 rounded-md border border-[#ffe69c] bg-[#fff3cd] px-4 py-3 text-sm text-[#664d03] transition-colors hover:bg-[#ffecb5]" data-testid="dashboard-pending-users-alert">
          <ShieldAlert className="size-5" />
          <span><b>{pending.length}</b> account{pending.length === 1 ? " is" : "s are"} waiting for your verification.</span>
          <span className="ml-auto font-semibold">Review →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Subjects" value={n(subjects.data?.length)} to="/subjects" testid="stat-subjects" />
        <StatCard label="Notes & materials" value={n(materials.data?.totalElements)} tone="#198754" to="/materials" testid="stat-materials" />
        <StatCard label="Test papers" value={n(papers.data?.totalElements)} tone="#ffc107" to="/test-papers" testid="stat-testpapers" />
        <StatCard label="Drawings" value={n(drawings.data?.totalElements)} tone="#dc3545" to="/drawings" testid="stat-drawings" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to="/subjects" className={buttonVariants()} data-testid="quick-upload-notes"><BookOpen /> Upload notes</Link>
        <Link to="/test-papers/new" className={buttonVariants()} data-testid="quick-upload-testpaper"><FileText /> Upload test paper</Link>
        <Link to="/canvas" className={buttonVariants({ variant: "outline" })} data-testid="quick-open-canvas"><Palette /> Open canvas</Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Latest materials" icon={<BookOpen className="size-4 text-muted-foreground" />} testid="dashboard-recent-materials" actions={<Link to="/materials" className="text-sm text-primary hover:underline">See all</Link>}>
          {materials.isLoading ? <Loading /> : materials.isError || !materials.data?.items.length ? <Empty text="Nothing uploaded yet. Be the first!" /> : (
            <ul className="divide-y">
              {materials.data.items.map((m) => (
                <li key={m.id}>
                  <Link to={`/materials/${m.id}`} className="flex items-center gap-3 py-2.5 transition-colors hover:text-primary" data-testid={`dashboard-material-${m.id}`}>
                    <span className={cn("rounded px-2 py-0.5 text-[11px] font-semibold", CATEGORY_STYLES[m.category])}>{CATEGORY_LABELS[m.category]}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{m.title}</span>
                    <span className="hidden truncate text-xs text-muted-foreground sm:inline">{placeLabel(m)}</span>
                    <span className="text-xs text-muted-foreground">{fmtAgo(m.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="My recent activity" icon={<Clock className="size-4 text-muted-foreground" />} testid="dashboard-recent-activity" actions={<Link to="/activity" className="text-sm text-primary hover:underline">See all</Link>}>
          {activity.isLoading ? <Loading /> : activity.isError || !activity.data?.items.length ? <Empty text="No activity yet." /> : (
            <ul className="space-y-2.5">
              {activity.data.items.map((a) => (
                <li key={a.id} className="flex items-center gap-2 text-sm">
                  <span className={cn("rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold", actionTone(a.action))}>{a.action}</span>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.details ?? (a.entityType ? `${a.entityType} #${a.entityId}` : "")}</span>
                  <span className="text-xs text-muted-foreground">{fmtAgo(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
