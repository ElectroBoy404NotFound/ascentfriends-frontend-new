import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Copy, Inbox, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFileUrl } from "@/lib/useFileUrl";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";

export function PageHeader({
  title, crumbs, actions,
}: { title: string; crumbs?: { label: ReactNode; to?: string }[]; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pb-4 pt-6">
      <div className="animate-rise">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight" data-testid="page-title">{title}</h1>
        <ol className="mt-3 flex flex-wrap items-center gap-1 rounded bg-[#e9ecef] px-3 py-2 text-sm text-muted-foreground" data-testid="page-breadcrumb">
          {(crumbs ?? [{ label: title }]).map((c, i, arr) => (
            <li key={i} className="flex items-center gap-1">
              {c.to ? <Link to={c.to} className="text-primary hover:underline">{c.label}</Link> : <span className={i === arr.length - 1 ? "text-[#495057]" : ""}>{c.label}</span>}
              {i < arr.length - 1 && <span className="px-1 text-[#adb5bd]">/</span>}
            </li>
          ))}
        </ol>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, icon, actions, children, className, testid }: {
  title?: ReactNode; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; testid?: string;
}) {
  return (
    <section className={cn("animate-rise overflow-hidden rounded-md border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]", className)} data-testid={testid}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b bg-[#f8f9fa] px-4 py-3">
          <div className="flex items-center gap-2 font-semibold">{icon}{title}</div>
          {actions}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Empty({ text, testid = "empty-state" }: { text: string; testid?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-sm text-muted-foreground" data-testid={testid}>
      <Inbox className="size-8 text-[#ced4da]" />
      {text}
    </div>
  );
}

export function Loading({ text = "Loading…" }: { text?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground" data-testid="loading-state">
      <Loader2 className="size-4 animate-spin" /> {text}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  return (
    <div className="rounded border border-[#f5c2c7] bg-[#f8d7da] px-4 py-3 text-sm text-[#842029]" data-testid="error-state">
      {error instanceof Error ? error.message : "Could not load this right now."}
    </div>
  );
}

export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 pt-4 text-sm" data-testid="pager">
      <Button variant="outline" size="sm" disabled={page <= 0} onClick={() => onPage(page - 1)} data-testid="pager-prev">
        <ChevronLeft /> Prev
      </Button>
      <span className="text-muted-foreground" data-testid="pager-info">Page {page + 1} of {totalPages}</span>
      <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => onPage(page + 1)} data-testid="pager-next">
        Next <ChevronRight />
      </Button>
    </div>
  );
}

export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = "Delete", onConfirm, pending,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string;
  confirmLabel?: string; onConfirm: () => void; pending?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="confirm-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="confirm-cancel-button">Cancel</Button>
          <Button variant="destructive" disabled={pending} onClick={onConfirm} data-testid="confirm-ok-button">
            {pending && <Loader2 className="animate-spin" />} {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Small helper: a button that asks before running a destructive action. */
export function DeleteButton({ label = "Delete", title, description, onConfirm, pending, testid, size = "sm" }: {
  label?: string; title: string; description?: string; onConfirm: () => Promise<unknown> | void; pending?: boolean;
  testid: string; size?: "sm" | "xs" | "default";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="destructive" size={size} onClick={() => setOpen(true)} data-testid={testid}>{label}</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        pending={pending}
        onConfirm={async () => {
          await onConfirm();
          setOpen(false);
        }}
      />
    </>
  );
}

export function AuthImage({ url, alt, className, testid }: { url: string; alt: string; className?: string; testid?: string }) {
  const { data, isError } = useFileUrl(url);
  if (isError) return <div className={cn("grid place-items-center bg-muted text-xs text-muted-foreground", className)}>Unavailable</div>;
  if (!data) return <div className={cn("animate-pulse bg-[#e9ecef]", className)} />;
  return <img src={data} alt={alt} className={cn("animate-pop", className)} data-testid={testid} />;
}

/** Locked-content card shown to students an admin hasn't verified yet. */
export function PendingVerification({ me }: { me: User }) {
  const copy = async () => {
    await navigator.clipboard?.writeText(me.verificationCode ?? "").catch(() => undefined);
    toast.success("Verification code copied");
  };
  return (
    <div className="mt-6 animate-rise overflow-hidden rounded-md border border-[#ffe69c] bg-white" data-testid="pending-verification-card">
      <div className="flex items-center gap-2 bg-[#fff3cd] px-5 py-3 font-semibold text-[#664d03]">
        <Lock className="size-4" /> Your account is waiting for verification
      </div>
      <div className="grid gap-6 p-5 md:grid-cols-[auto_1fr] md:items-center">
        <div className="rounded-md border border-dashed border-[#ffc107] bg-[#fffaf0] px-6 py-4 text-center">
          <div className="text-xs uppercase tracking-wider text-[#856404]">Your verification code</div>
          <div className="mt-1 font-mono text-4xl font-bold tracking-[0.2em] text-primary" data-testid="pending-verification-code">
            {me.verificationCode ?? "——"}
          </div>
          <Button variant="outline" size="sm" className="mt-3" onClick={copy} data-testid="copy-verification-code-button">
            <Copy /> Copy code
          </Button>
        </div>
        <div className="text-sm leading-relaxed text-[#495057]">
          <p className="mb-2">Notes, test papers, drawings and messages unlock once the admin verifies you.</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Send the admin your roll number <b className="font-mono" data-testid="pending-roll-number">{me.rollNumber ?? "—"}</b> and the code shown here.</li>
            <li>The admin checks that the code matches on their dashboard and clicks <b>Verify</b>.</li>
            <li>Refresh this page and everything unlocks.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, tone = "#0d6efd", to, testid }: { label: string; value: ReactNode; tone?: string; to?: string; testid: string }) {
  const body = (
    <div className="animate-rise rounded-md border border-t-[3px] bg-white p-4 transition-shadow hover:shadow-md" style={{ borderTopColor: tone }} data-testid={testid}>
      <div className="font-heading text-3xl font-bold">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}
