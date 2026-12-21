import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorNote, Loading, PageHeader, Pager, Panel } from "@/components/common";
import { AuditTable } from "@/components/AuditTable";
import { SimpleSelect } from "@/components/content";
import { api, qs } from "@/lib/nidofy";
import { AUDIT_ACTIONS } from "@/lib/format";
import type { AuditEntry, Paged } from "@/lib/types";

const ENTITY_TYPES = ["USER", "SUBJECT", "CHAPTER", "MATERIAL", "TESTPAPER", "DRAWING"];
const empty = { username: "", action: "ALL", entityType: "ALL", from: "", to: "" };

export default function AdminAudit() {
  const [form, setForm] = useState(empty);
  const [filters, setFilters] = useState(empty);
  const [page, setPage] = useState(0);
  const q = useQuery({
    queryKey: ["admin-audit", filters, page],
    queryFn: () => api.get<Paged<AuditEntry>>(`/admin/audit${qs({
      username: filters.username.trim(),
      action: filters.action === "ALL" ? null : filters.action,
      entityType: filters.entityType === "ALL" ? null : filters.entityType,
      from: filters.from ? `${filters.from}T00:00:00` : null,
      to: filters.to ? `${filters.to}T23:59:59` : null,
      page, size: 50,
    })}`),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setFilters(form);
  };

  return (
    <>
      <PageHeader title="Audit Log" crumbs={[{ label: "Admin" }, { label: "Audit log" }]} />
      <form onSubmit={submit} className="mb-4 grid gap-3 rounded-md border bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_220px_160px_150px_150px_auto]" data-testid="audit-filter-form">
        <Input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="h-9" data-testid="audit-username-input" />
        <SimpleSelect value={form.action} onChange={(v) => setForm({ ...form, action: v })} options={[{ value: "ALL", label: "All actions" }, ...AUDIT_ACTIONS.map((a) => ({ value: a, label: a }))]} testid="audit-action-select" />
        <SimpleSelect value={form.entityType} onChange={(v) => setForm({ ...form, entityType: v })} options={[{ value: "ALL", label: "All entities" }, ...ENTITY_TYPES.map((a) => ({ value: a, label: a }))]} testid="audit-entity-select" />
        <Input type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} className="h-9" aria-label="From" data-testid="audit-from-input" />
        <Input type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} className="h-9" aria-label="To" data-testid="audit-to-input" />
        <div className="flex gap-2">
          <Button type="submit" data-testid="audit-search-button"><Search /> Filter</Button>
          <Button type="button" variant="outline" onClick={() => { setForm(empty); setFilters(empty); setPage(0); }} data-testid="audit-reset-button">Reset</Button>
        </div>
      </form>
      <Panel title={`Entries${q.data ? ` (${q.data.totalElements})` : ""}`} className="[&>div:last-child]:p-0" testid="admin-audit-panel">
        {q.isLoading ? <div className="px-4"><Loading /></div> : q.error ? <div className="p-4"><ErrorNote error={q.error} /></div> : <AuditTable items={q.data?.items ?? []} showUser />}
      </Panel>
      {q.data && <Pager page={page} totalPages={q.data.totalPages} onPage={setPage} />}
    </>
  );
}
