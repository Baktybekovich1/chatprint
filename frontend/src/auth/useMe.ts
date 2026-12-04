import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "../api/client";

export type Me = { id: number; email: string; name: string };

export const ME_KEY = ["me"] as const;

/** Current user; `null` when logged out (backend answers 403). */
export function useMe() {
  return useQuery<Me | null>({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await api<Me>("/auth/me");
      } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 401)) return null;
        throw e;
      }
    },
    staleTime: 60_000,
  });
}
