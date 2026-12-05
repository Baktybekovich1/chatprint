import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import { routes } from "../routes";
import i18n from "../i18n";

afterEach(cleanup);

test("/privacy renders the policy heading in ru and footer link", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
  await i18n.changeLanguage("ru");
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/privacy"] })} />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("heading", { level: 1, name: "Политика конфиденциальности" })).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: "Политика конфиденциальности" }).length).toBeGreaterThan(0);
});
