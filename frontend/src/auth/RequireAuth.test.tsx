import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import RequireAuth from "./RequireAuth";

function mockMe(status: number) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      status === 200
        ? new Response(JSON.stringify({ id: 1, email: "a@b.c", name: "Aigul" }), { status })
        : new Response(JSON.stringify({ code: "forbidden" }), { status }),
    ),
  );
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <div>landing</div> },
      { path: "/upload", element: <RequireAuth><div>secret</div></RequireAuth> },
    ],
    { initialEntries: [path] },
  );
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={qc}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
}

afterEach(() => vi.unstubAllGlobals());

test("redirects to / when /api/auth/me is 403", async () => {
  mockMe(403);
  const router = renderAt("/upload");
  expect(await screen.findByText("landing")).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/");
  expect(router.state.location.state).toEqual({ from: "/upload", login: true });
});

test("renders children when logged in", async () => {
  mockMe(200);
  renderAt("/upload");
  expect(await screen.findByText("secret")).toBeInTheDocument();
});
