import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import Upload from "./Upload";
import i18n from "../i18n";

function setup() {
  const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  const router = createMemoryRouter(
    [
      { path: "/upload", element: <Upload /> },
      { path: "/processing/:id", element: <div>processing page</div> },
    ],
    { initialEntries: ["/upload"] },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, fetchMock };
}

class FakeXHR {
  static last: FakeXHR;
  upload: { onprogress?: (e: unknown) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  status = 0;
  responseText = "";
  headers: Record<string, string> = {};
  withCredentials = false;
  method = "";
  url = "";
  body: unknown;
  open(m: string, u: string) { this.method = m; this.url = u; FakeXHR.last = this; }
  setRequestHeader(k: string, v: string) { this.headers[k] = v; }
  send(b: unknown) { this.body = b; }
  finish(status: number, text: string) { this.status = status; this.responseText = text; this.onload?.(); }
}

beforeEach(async () => {
  await i18n.changeLanguage("ru");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function pick(file: File) {
  fireEvent.change(screen.getByTestId("file-input"), { target: { files: [file] } });
}

test("rejects a 600 MB file with too_large and never calls fetch", async () => {
  const { fetchMock } = setup();
  const f = new File([], "r.json");
  Object.defineProperty(f, "size", { value: 600 * 1024 * 1024 });
  pick(f);
  expect(await screen.findByText(i18n.t("errors.too_large"))).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("rejects non-json extension", async () => {
  const { fetchMock } = setup();
  pick(new File(["x"], "r.png"));
  expect(await screen.findByText(i18n.t("errors.not_json"))).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("uploads, shows progress, navigates to processing", async () => {
  vi.stubGlobal("XMLHttpRequest", FakeXHR);
  document.cookie = "csrftoken=tok123";
  const { router } = setup();
  pick(new File(["{}"], "r.json"));
  await waitFor(() => expect(FakeXHR.last?.method).toBe("POST"));
  expect(FakeXHR.last.url).toBe("/api/uploads");
  expect(FakeXHR.last.headers["X-CSRFToken"]).toBe("tok123");
  expect(FakeXHR.last.withCredentials).toBe(true);
  act(() => FakeXHR.last.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 }));
  await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50"));
  expect(screen.getByTestId("file-input")).toBeDisabled();
  act(() => FakeXHR.last.finish(202, JSON.stringify({ version_id: "abc" })));
  await waitFor(() => expect(router.state.location.pathname).toBe("/processing/abc"));
});

test("maps server 413 without JSON to too_large", async () => {
  vi.stubGlobal("XMLHttpRequest", FakeXHR);
  document.cookie = "csrftoken=tok123";
  setup();
  pick(new File(["{}"], "r.json"));
  await waitFor(() => expect(FakeXHR.last?.method).toBe("POST"));
  act(() => FakeXHR.last.finish(413, "<html>"));
  expect(await screen.findByText(i18n.t("errors.too_large"))).toBeInTheDocument();
});

test("accepts .txt and .zip exports", async () => {
  for (const name of ["chat.txt", "WhatsApp Chat.ZIP"]) {
    cleanup();
    const { fetchMock } = setup();
    pick(new File(["x"], name));
    await waitFor(() => expect(screen.queryByText(i18n.t("errors.not_json"))).toBeNull());
    expect(screen.getByTestId("file-input")).toHaveAttribute("accept", expect.stringContaining(".zip"));
    void fetchMock;
  }
});
