import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import { routes } from "../routes";
import i18n from "../i18n";

test("renders layout, switches language and toggles theme", async () => {
  await i18n.changeLanguage("ru");
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/nope"] })} />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("heading")).toHaveTextContent("Страница не найдена");
  await userEvent.click(screen.getByRole("button", { name: /Язык/ }));
  await userEvent.click(screen.getByRole("button", { name: "English" }));
  expect(screen.getByRole("heading")).toHaveTextContent("Page not found");
  await userEvent.click(screen.getByRole("button", { name: /theme/i }));
  expect(localStorage.getItem("theme")).toMatch(/dark|light/);
});
