import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

export default function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle?: string; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#0d6efd] bg-[linear-gradient(180deg,#212529_0,#212529_45%,#f8f9fa_45%)]">
      <header className="flex h-14 items-center px-5">
        <Link to="/" className="flex items-center gap-2 font-heading text-[17px] font-bold text-white" data-testid="auth-brand-link">
          <GraduationCap className="size-5 text-[#6ea8fe]" /> Ascent Study Hub
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-6 md:pt-14">
        <div className="w-full max-w-[460px] animate-rise overflow-hidden rounded-lg border bg-white shadow-[0_1rem_3rem_rgba(0,0,0,0.175)]">
          <div className="border-b px-6 py-5">
            <h1 className="text-center text-2xl font-bold tracking-tight" data-testid="auth-title">{title}</h1>
            {subtitle && <p className="mt-1 text-center text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="px-6 py-6">{children}</div>
          {footer && <div className="border-t bg-[#f8f9fa] px-6 py-3 text-center text-sm">{footer}</div>}
        </div>
      </main>
      <footer className="py-4 text-center text-sm text-muted-foreground">
        Made with <span className="text-[#e63946]">&#10084;</span> by an SOS
      </footer>
    </div>
  );
}

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-[#212529]">{label}</label>
      {children}
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
