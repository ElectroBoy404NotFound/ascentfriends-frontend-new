import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorNote, Loading, PageHeader, Pager, Panel } from "@/components/common";
import { AuditTable } from "@/components/AuditTable";
import { SimpleSelect } from "@/components/content";
import { api, qs } from "@/lib/nidofy";
import { AUDIT_ACTIONS } from "@/lib/format";
import type { AuditEntry, Paged } from "@/lib/types";

export default function Activity() {
  const [action, setAction] = useState("ALL");
  const [page, setPage] = useState(0);
  const q = useQuery({
    queryKey: ["audit-me", action, page],
    queryFn: () => api.get<Paged<AuditEntry>>(`/audit/me${qs({ action: action === "ALL" ? null : action, page, size: 30 })}`),
  });
  return (
    <>
      <PageHeader title="My Activity" crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Activity" }]} />
      <div className="mb-4 w-full max-w-xs">
        <SimpleSelect value={action} onChange={(v) => { setAction(v); setPage(0); }} options={[{ value: "ALL", label: "All actions" }, ...AUDIT_ACTIONS.map((a) => ({ value: a, label: a }))]} testid="activity-action-select" />
      </div>
      <Panel title={`Audit trail${q.data ? ` (${q.data.totalElements})` : ""}`} className="[&>div:last-child]:p-0" testid="activity-panel">
        {q.isLoading ? <div className="px-4"><Loading /></div> : q.error ? <div className="p-4"><ErrorNote error={q.error} /></div> : <AuditTable items={q.data?.items ?? []} />}
      </Panel>
      {q.data && <Pager page={page} totalPages={q.data.totalPages} onPage={setPage} />}
    </>
  );
}
