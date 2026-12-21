import { Empty } from "@/components/common";
import { actionTone, fmtDateTime } from "@/lib/format";
import type { AuditEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AuditTable({ items, showUser = false }: { items: AuditEntry[]; showUser?: boolean }) {
  if (!items.length) return <Empty text="No activity found." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" data-testid="audit-table">
        <thead className="bg-[#f8f9fa] text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5 font-semibold">When</th>
            {showUser && <th className="px-4 py-2.5 font-semibold">User</th>}
            <th className="px-4 py-2.5 font-semibold">Action</th>
            <th className="px-4 py-2.5 font-semibold">Target</th>
            <th className="px-4 py-2.5 font-semibold">Details</th>
            {showUser && <th className="px-4 py-2.5 font-semibold">IP</th>}
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((a) => (
            <tr key={a.id} className="transition-colors hover:bg-[#f8f9fa]" data-testid={`audit-row-${a.id}`}>
              <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs">{fmtDateTime(a.createdAt)}</td>
              {showUser && <td className="px-4 py-2.5 font-medium">{a.username ?? "—"}</td>}
              <td className="px-4 py-2.5"><span className={cn("rounded px-2 py-0.5 font-mono text-[11px] font-semibold", actionTone(a.action))}>{a.action}</span></td>
              <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">{a.entityType ? `${a.entityType}${a.entityId ? ` #${a.entityId}` : ""}` : "—"}</td>
              <td className="max-w-md truncate px-4 py-2.5" title={a.details ?? ""}>{a.details ?? "—"}</td>
              {showUser && <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted-foreground">{a.ipAddress ?? "—"}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
