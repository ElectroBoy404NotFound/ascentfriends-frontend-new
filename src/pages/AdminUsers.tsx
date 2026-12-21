import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BadgeCheck, Copy, Loader2, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DeleteButton, Empty, ErrorNote, Loading, PageHeader, Panel, StatCard } from "@/components/common";
import { FormRow, refreshData } from "@/components/content";
import { useMe } from "@/lib/auth";
import { api, errMsg } from "@/lib/nidofy";
import { fmtDate } from "@/lib/format";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "PENDING" | "VERIFIED" | "ALL";

function Pill({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return <span className={cn("rounded px-2 py-0.5 text-[11px] font-semibold", on ? "bg-[#d1e7dd] text-[#0f5132]" : "bg-[#f8d7da] text-[#842029]")}>{on ? yes : no}</span>;
}

export default function AdminUsers() {
  const { data: me } = useMe();
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<User | null>(null);
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => api.get<User[]>("/admin/users/list") });
  const activate = useMutation({
    mutationFn: (id: number) => api.post<User>(`/admin/users/activate/${id}`),
    onSuccess: (u) => { toast.success(`${u.username} activated`); void refreshData(); },
    onError: (e) => toast.error(errMsg(e)),
  });

  const all = users.data ?? [];
  const pending = all.filter((u) => !u.verified && !u.admin);
  const term = q.trim().toLowerCase();
  const shown = all
    .filter((u) => (filter === "ALL" ? true : filter === "PENDING" ? !u.verified && !u.admin : u.verified || u.admin))
    .filter((u) => !term || [u.username, u.fullname, u.email, u.rollNumber, u.verificationCode].some((v) => v?.toLowerCase().includes(term)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const remove = async (u: User) => {
    try {
      await api.del(`/admin/users/delete/${u.id}`);
      toast.success(`${u.username} deleted`);
      await refreshData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHeader title="Users & Verification" crumbs={[{ label: "Admin" }, { label: "Users" }]} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Awaiting verification" value={pending.length} tone="#ffc107" testid="stat-pending-users" />
        <StatCard label="Verified students" value={all.filter((u) => u.verified && !u.admin).length} tone="#198754" testid="stat-verified-users" />
        <StatCard label="Total accounts" value={all.length} tone="#0d6efd" testid="stat-total-users" />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex overflow-hidden rounded border bg-white" data-testid="users-filter">
          {(["PENDING", "VERIFIED", "ALL"] as Filter[]).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={cn("border-r px-3 py-1.5 text-sm capitalize transition-colors last:border-r-0", filter === f ? "bg-primary text-white" : "hover:bg-[#f8f9fa]")} data-testid={`users-filter-${f.toLowerCase()}`}>
              {f.toLowerCase()}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, roll no, code…" className="h-9 bg-white pl-8" data-testid="users-search-input" />
        </div>
      </div>
      <Panel title={`Accounts (${shown.length})`} className="[&>div:last-child]:p-0" testid="users-panel">
        {users.isLoading ? <div className="px-4"><Loading /></div> : users.error ? <div className="p-4"><ErrorNote error={users.error} /></div> : !shown.length ? (
          <Empty text={filter === "PENDING" ? "Nobody is waiting for verification." : "No users match."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="users-table">
              <thead className="bg-[#f8f9fa] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">User</th>
                  <th className="px-4 py-2.5 font-semibold">Roll no.</th>
                  <th className="px-4 py-2.5 font-semibold">Verification code</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Joined</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shown.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-[#f8f9fa]" data-testid={`user-row-${u.id}`}>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{u.fullname || u.username}</div>
                      <div className="text-xs text-muted-foreground">@{u.username}{u.email ? ` · ${u.email}` : ""}</div>
                    </td>
                    <td className="px-4 py-3 font-mono" data-testid={`user-roll-${u.id}`}>{u.rollNumber ?? "—"}</td>
                    <td className="px-4 py-3">
                      {u.verificationCode ? (
                        <button
                          type="button"
                          onClick={() => { void navigator.clipboard?.writeText(u.verificationCode ?? ""); toast.success("Code copied"); }}
                          className="inline-flex items-center gap-1.5 rounded border border-dashed border-[#adb5bd] bg-[#f8f9fa] px-2 py-1 font-mono text-[15px] font-bold tracking-widest transition-colors hover:border-primary"
                          data-testid={`user-code-${u.id}`}
                          title="Copy code"
                        >
                          {u.verificationCode} <Copy className="size-3.5 text-muted-foreground" />
                        </button>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1" data-testid={`user-status-${u.id}`}>
                        {u.admin && <span className="rounded bg-nav px-2 py-0.5 text-[11px] font-semibold text-white">Admin</span>}
                        <Pill on={u.verified} yes="Verified" no="Pending" />
                        {!u.enabled && <Pill on={false} yes="" no="Disabled" />}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{fmtDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {!u.verified && (
                          <Button size="sm" className="bg-[#198754] hover:bg-[#157347]" disabled={activate.isPending && activate.variables === u.id} onClick={() => activate.mutate(u.id)} data-testid={`activate-user-${u.id}`}>
                            {activate.isPending && activate.variables === u.id ? <Loader2 className="animate-spin" /> : <BadgeCheck />} Activate
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => setEditing(u)} data-testid={`edit-user-${u.id}`} aria-label="Edit user"><Pencil /></Button>
                        {u.id !== me?.id && <DeleteButton size="sm" label="" title={`Delete ${u.username}?`} description="This removes the account permanently." onConfirm={() => remove(u)} testid={`delete-user-${u.id}`} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {editing && <EditUserDialog user={editing} self={editing.id === me?.id} onClose={() => setEditing(null)} />}
    </>
  );
}

function EditUserDialog({ user, self, onClose }: { user: User; self: boolean; onClose: () => void }) {
  const [f, setF] = useState({ fullname: user.fullname ?? "", username: user.username, email: user.email ?? "", password: "", enabled: user.enabled, admin: user.admin });
  const [pending, setPending] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    try {
      await api.post("/admin/users/update", {
        userid: user.id, fullname: f.fullname.trim(), username: f.username.trim(), email: f.email.trim(),
        enabled: f.enabled, isAdmin: f.admin, ...(f.password ? { password: f.password } : {}),
      });
      toast.success("User updated");
      await refreshData();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-testid="edit-user-dialog">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit @{user.username}</DialogTitle>
            <DialogDescription>Roll no. {user.rollNumber ?? "—"}</DialogDescription>
          </DialogHeader>
          <FormRow label="Full name"><Input value={f.fullname} onChange={(e) => setF({ ...f, fullname: e.target.value })} data-testid="edit-user-fullname-input" /></FormRow>
          <div className="grid grid-cols-2 gap-3">
            <FormRow label="Username"><Input required value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} data-testid="edit-user-username-input" /></FormRow>
            <FormRow label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="edit-user-email-input" /></FormRow>
          </div>
          <FormRow label="New password" hint="Leave empty to keep the current password"><Input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} data-testid="edit-user-password-input" /></FormRow>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={f.enabled} disabled={self} onChange={(e) => setF({ ...f, enabled: e.target.checked })} data-testid="edit-user-enabled-checkbox" /> Account enabled</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={f.admin} disabled={self} onChange={(e) => setF({ ...f, admin: e.target.checked })} data-testid="edit-user-admin-checkbox" /> Administrator</label>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending} data-testid="edit-user-save-button">{pending && <Loader2 className="animate-spin" />} Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
