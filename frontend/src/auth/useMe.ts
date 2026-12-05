import { useQuery, type QueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../api/client";

export type Me = { id: number; email: string; name: string };

export const ME_KEY = ["me"] as const;

async function fetchMe(): Promise<Me | null> {
  try {
    // The backend answers 200 with a null body for anonymous visitors; 401/403 is still tolerated
    // (older backend / proxies) and treated the same way.
    return (await api<Me | null>("/auth/me")) ?? null;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 403 || e.status === 401)) return null;
    throw e;
  }
}

/** Current user; `null` when logged out. */
export function useMe() {
  return useQuery<Me | null>({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 60_000, retry: false });
}

/** Display name: name, else the email local part. */
export function displayName(me: Me): string {
  return me.name?.trim() || me.email?.split("@")[0] || "?";
}

/** Drop every cached query (previous user's data must not survive a session change), then reload `me`. */
export async function resetSession(qc: QueryClient): Promise<void> {
  qc.clear();
  await qc.fetchQuery({ queryKey: ME_KEY, queryFn: fetchMe }).catch(() => undefined);
}
