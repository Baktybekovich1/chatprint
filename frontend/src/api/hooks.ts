import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, ensureCsrf } from "./client";
import type { Report } from "../report/types";

export type VersionStatus = "pending" | "processing" | "done" | "failed";
export type VersionStage = "" | "parse" | "count" | "words" | "charts";

export type Version = {
  id: string;
  status: VersionStatus;
  stage: VersionStage;
  error_code: string;
  chat?: unknown;
  created_at?: string;
  message_count?: number | null;
  first_date?: string | null;
  last_date?: string | null;
  data?: Report | null;
  share?: ShareState | null;
};

export type ShareState = { enabled: boolean; token: string | null; aliases: Record<string, string | null> };

const POLL_MS = 2000;

/** GET /api/versions/:id; polls every 2 s while the version is pending/processing. */
export function useVersion(id: string | undefined, { poll = true }: { poll?: boolean } = {}) {
  return useQuery<Version>({
    queryKey: ["version", id],
    queryFn: () => api<Version>(`/versions/${id}`),
    enabled: !!id,
    // 4xx (404/403) is final: show it at once; network/5xx keep a few retries.
    retry: (count, err) =>
      !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 3,
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      return poll && (s === "pending" || s === "processing") ? POLL_MS : false;
    },
  });
}

function csrfCookie(): string | null {
  const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Parse an error response like api() does; any 413 means too_large (nginx may answer non-JSON). */
function toApiError(status: number, text: string): ApiError {
  let code = "internal";
  try {
    const data = JSON.parse(text);
    if (data && typeof data.code === "string") code = data.code;
  } catch {
    /* non-JSON error body */
  }
  if (status === 413) code = "too_large";
  return new ApiError(status, code);
}

/** Multipart upload via XHR (fetch has no upload progress). progress is 0..1. */
export function useUpload() {
  const [progress, setProgress] = useState(0);

  const start = useCallback(async (file: File): Promise<string> => {
    setProgress(0);
    await ensureCsrf();
    return new Promise<string>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/uploads");
      xhr.withCredentials = true; // same-origin cookies (session + csrf)
      const token = csrfCookie();
      if (token) xhr.setRequestHeader("X-CSRFToken", token);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) setProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const id = JSON.parse(xhr.responseText).version_id;
            if (typeof id === "string") {
              setProgress(1);
              return resolve(id);
            }
          } catch {
            /* fall through */
          }
          return reject(new ApiError(xhr.status, "internal"));
        }
        reject(toApiError(xhr.status, xhr.responseText));
      };
      xhr.onerror = () => reject(new ApiError(0, "internal"));
      const form = new FormData();
      form.append("file", file);
      xhr.send(form);
    });
  }, []);

  return { start, progress };
}

export type ChatVersion = {
  id: string;
  status: VersionStatus;
  created_at: string;
  message_count: number | null;
  first_date: string | null;
  last_date: string | null;
};

export type Chat = {
  id: number;
  title: string;
  created_at: string;
  versions: ChatVersion[]; // newest first
};

export const CHATS_KEY = ["chats"] as const;

/** GET /api/chats */
export function useChats() {
  return useQuery<Chat[]>({ queryKey: CHATS_KEY, queryFn: () => api<Chat[]>("/chats") });
}

function useChatsMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => {
      await ensureCsrf();
      return fn(v);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CHATS_KEY }),
  });
}

/** PATCH /api/chats/:id {title} */
export function useRenameChat() {
  return useChatsMutation(({ id, title }: { id: number; title: string }) =>
    api<Chat>(`/chats/${id}`, { method: "PATCH", json: { title } }),
  );
}

/** DELETE /api/chats/:id */
export function useDeleteChat() {
  return useChatsMutation((id: number) => api<void>(`/chats/${id}`, { method: "DELETE" }));
}

/** DELETE /api/versions/:id (the chat disappears with its last version) */
export function useDeleteVersion() {
  return useChatsMutation((id: string) => api<void>(`/versions/${id}`, { method: "DELETE" }));
}

/** PUT /api/versions/:id/share; omit `aliases` to keep the stored ones, `{}` clears them. */
export function useShare(versionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { enabled: boolean; aliases?: Record<string, string | null> }) => {
      await ensureCsrf();
      return api<ShareState>(`/versions/${versionId}/share`, { method: "PUT", json: body });
    },
    onSuccess: (share) =>
      qc.setQueryData<Version>(["version", versionId], (v) => (v ? { ...v, share } : v)),
  });
}

/** GET /api/public/:token (no auth); 404 means the link is disabled or unknown. */
export function usePublicReport(token: string | undefined) {
  return useQuery<{ data: Report }>({
    queryKey: ["public", token],
    queryFn: () => api<{ data: Report }>(`/public/${token}`),
    enabled: !!token,
    retry: (count, err) =>
      !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 3,
  });
}
