import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity, BookOpen, Clock, FileText, GraduationCap, Images, Layers, LayoutDashboard, LogOut, Menu,
  MessageSquare, Palette, Search, ShieldCheck, User as UserIcon,
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { displayName, logout, useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Item = { label: string; to: string; icon: typeof BookOpen; testid: string };
const SECTIONS: { heading: string; admin?: boolean; items: Item[] }[] = [
  { heading: "Core", items: [{ label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, testid: "nav-dashboard" }] },
  {
    heading: "Academics",
    items: [
      { label: "Subjects & Notes", to: "/subjects", icon: BookOpen, testid: "nav-subjects" },
      { label: "Browse Materials", to: "/materials", icon: Search, testid: "nav-materials" },
      { label: "Test Papers & Keys", to: "/test-papers", icon: FileText, testid: "nav-test-papers" },
    ],
  },
  {
    heading: "Fun & Community",
    items: [
      { label: "Drawing Canvas", to: "/canvas", icon: Palette, testid: "nav-canvas" },
      { label: "Drawings Gallery", to: "/drawings", icon: Images, testid: "nav-drawings" },
      { label: "Messages", to: "/messages", icon: MessageSquare, testid: "nav-messages" },
      { label: "My Activity", to: "/activity", icon: Clock, testid: "nav-activity" },
    ],
  },
  {
    heading: "Administration",
    admin: true,
    items: [
      { label: "Users & Verification", to: "/admin/users", icon: ShieldCheck, testid: "nav-admin-users" },
      { label: "Manage Content", to: "/admin/content", icon: Layers, testid: "nav-admin-content" },
      { label: "Audit Log", to: "/admin/audit", icon: Activity, testid: "nav-admin-audit" },
    ],
  },
];

export default function AppLayout() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const doLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top navbar */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 bg-nav px-3 text-white shadow-[0_1px_0_#000]">
        <Link to="/dashboard" className="flex w-[205px] items-center gap-2 pl-2 font-heading text-[17px] font-bold tracking-tight" data-testid="nav-brand-link">
          <GraduationCap className="size-5 text-[#6ea8fe]" />
          Ascent Study Hub
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="grid size-9 place-items-center rounded text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Toggle sidebar"
          data-testid="sidebar-toggle-button"
        >
          <Menu className="size-5" />
        </button>
        <div className="ml-auto flex items-center gap-3">
          {me && (
            <span
              className={cn(
                "hidden rounded-full px-2.5 py-0.5 text-xs font-semibold sm:inline-block",
                me.admin ? "bg-[#0d6efd] text-white" : me.verified ? "bg-[#198754] text-white" : "bg-[#ffc107] text-[#212529]",
              )}
              data-testid="nav-status-pill"
            >
              {me.admin ? "Admin" : me.verified ? "Verified" : "Pending verification"}
            </span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex items-center gap-2 rounded px-2 py-1.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              data-testid="nav-user-menu-trigger"
            >
              <UserIcon className="size-4" />
              <span className="hidden max-w-[140px] truncate md:inline">{me ? displayName(me) : "Account"}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {me && (
                <>
                  <DropdownMenuLabel className="font-normal">
                    <div className="font-semibold text-foreground">{displayName(me)}</div>
                    <div className="text-xs text-muted-foreground">@{me.username} · Roll {me.rollNumber ?? "—"}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Code: <span className="font-mono font-semibold text-primary" data-testid="nav-verification-code">{me.verificationCode ?? "—"}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => navigate("/activity")} data-testid="nav-menu-activity">
                <Clock /> My activity
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={doLogout} data-testid="nav-logout-button">
                <LogOut /> Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Sidenav */}
      <aside
        className={cn(
          "fixed bottom-0 left-0 top-14 z-30 flex w-[225px] flex-col bg-nav text-[#e9ecef] transition-transform duration-150 ease-in-out",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
        data-testid="sidebar"
      >
        <nav className="flex-1 overflow-y-auto pb-4 [scrollbar-color:#495057_transparent] [scrollbar-width:thin]">
          {SECTIONS.filter((s) => !s.admin || me?.admin).map((s) => (
            <div key={s.heading}>
              <div className="px-4 pb-2 pt-6 text-[11px] font-bold uppercase tracking-wider text-white/25">{s.heading}</div>
              {s.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.to === "/canvas"}
                  onClick={() => setOpen(false)}
                  data-testid={it.testid}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 border-l-[3px] px-4 py-2.5 text-[14.5px] transition-colors",
                      isActive
                        ? "border-[#0d6efd] bg-white/[0.04] text-white"
                        : "border-transparent text-white/55 hover:bg-white/[0.03] hover:text-white",
                    )
                  }
                >
                  <it.icon className="size-4 opacity-70" />
                  {it.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="bg-nav-deep px-4 py-3 text-xs">
          <div className="text-white/40">Logged in as:</div>
          <div className="truncate font-medium text-white/80" data-testid="sidebar-footer-user">
            {me ? `${displayName(me)} (Roll ${me.rollNumber ?? "—"})` : "…"}
          </div>
        </div>
      </aside>
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 top-14 z-20 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
          data-testid="sidebar-backdrop"
        />
      )}

      {/* Content */}
      <div className="flex min-h-screen flex-col pt-14 lg:pl-[225px]">
        <main className="flex-1 px-4 pb-10 md:px-6">
          <Outlet />
        </main>
        <footer className="border-t bg-[#f8f9fa] px-6 py-4 text-sm text-muted-foreground">
          Made for ASB @ AMC
        </footer>
      </div>
    </div>
  );
}
