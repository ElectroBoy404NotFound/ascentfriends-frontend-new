import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, session } from "@/lib/nidofy";
import { queryClient } from "@/lib/queryClient";
import type { LoginResponse, User, UserSummary } from "@/lib/types";

export function useHasSession(): boolean {
  return useSyncExternalStore(session.subscribe, () => !!session.token());
}

export function useMe() {
  const has = useHasSession();
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api.get<User>("/info/users/me"),
    enabled: has,
    staleTime: 30_000,
  });
}

/** Verified students and admins can see study content. */
export const canSeeContent = (u: User | undefined) => !!u && (u.verified || u.admin);

/** Uploader or admin may edit/delete. */
export const canManage = (me: User | undefined, owner: UserSummary | null | undefined) =>
  !!me && (me.admin || (!!owner && owner.id === me.id));

export async function login(loginId: string, password: string) {
  const res = await api.post<LoginResponse>("/userauth/login", { login: loginId.trim(), password });
  queryClient.clear();
  session.set(res.token, res.refreshToken);
}

export async function logout() {
  const jwtToken = session.token();
  const refreshToken = session.refresh();
  if (jwtToken && refreshToken) {
    await api.post("/userauth/logout", { jwtToken, refreshToken }).catch(() => undefined);
  }
  session.clear();
  queryClient.clear();
}

export const displayName = (u: UserSummary | User | null | undefined) =>
  u ? u.fullname || u.username : "Deleted user";
