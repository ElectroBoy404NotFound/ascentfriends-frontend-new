import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { PageHeader, PendingVerification, Loading } from "@/components/common";
import { canSeeContent, useHasSession, useMe } from "@/lib/auth";

export function RequireAuth({ children }: { children: ReactNode }) {
  const has = useHasSession();
  const loc = useLocation();
  if (!has) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <>{children}</>;
}

/** Locks study content until an admin verifies the account. */
export function VerifiedOnly() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <Loading />;
  if (me && !canSeeContent(me)) {
    return (
      <>
        <PageHeader title="Content locked" />
        <PendingVerification me={me} />
      </>
    );
  }
  return <Outlet />;
}

export function AdminOnly() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <Loading />;
  if (!me?.admin) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
