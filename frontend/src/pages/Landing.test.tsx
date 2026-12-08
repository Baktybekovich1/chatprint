import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import { routes } from "../routes";
import i18n from "../i18n";

const demo = {
  meta: { message_count: 3519, days_span: 183 },
  sections: {
    calls: { initiated: { user1: 23, user2: 24 } },
    contagious: [{ word: "a" }, { word: "b" }, { word: "c" }],
  },
};

function setup(user: object | null, demoOk = true) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (String(url).includes("demo-report")) {
        return demoOk ? new Response(JSON.stringify(demo)) : new Response("no", { status: 500 });
      }
      return user
        ? new Response(JSON.stringify(user), { status: 200, headers: { "content-type": "application/json" } })
        : new Response("{}", { status: 403 });
    }),
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/"] })} />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

beforeEach(async () => {
  await i18n.changeLanguage("ru");
});

test("logged out: sign-in button, demo link, 4 steps, privacy", async () => {
  setup(null);
  expect((await screen.findAllByRole("button", { name: "Войти через Google" })).length).toBeGreaterThan(0);
  expect(screen.getByRole("link", { name: "Посмотреть пример" })).toHaveAttribute("href", "/demo");
  for (let i = 1; i <= 4; i++) expect(screen.getByTestId(`howto-step-${i}`)).toBeInTheDocument();
  expect(screen.getByTestId("privacy")).toBeInTheDocument();
});

test("logged in: link to upload instead of sign-in", async () => {
  setup({ id: 1, email: "a@b.c", name: "A" });
  const link = await screen.findByRole("link", { name: "Загрузить чат" });
  expect(link).toHaveAttribute("href", "/upload");
  expect(screen.queryByRole("button", { name: "Войти через Google" })).not.toBeInTheDocument();
});

test("shows demo numbers from /demo-report.json", async () => {
  setup(null);
  expect(await screen.findByTestId("stat-messages")).toHaveTextContent(/3\D?519/);
  expect(screen.getByTestId("stat-days")).toHaveTextContent("183");
  expect(screen.getByTestId("stat-calls")).toHaveTextContent("47");
  expect(screen.getByTestId("stat-words")).toHaveTextContent("3");
});

test("hides numbers block when demo fetch fails", async () => {
  setup(null, false);
  await screen.findAllByRole("button", { name: "Войти через Google" });
  expect(screen.queryByTestId("stat-messages")).not.toBeInTheDocument();
});

test("logged-out landing renders exactly one Google sign-in button", async () => {
  setup(null);
  const title = i18n.t("auth.noClientId");
  await screen.findAllByTitle(title);
  expect(screen.getAllByTitle(title)).toHaveLength(1);
});

test("howto has Telegram and WhatsApp tabs", async () => {
  setup(null);
  const wa = await screen.findByRole("tab", { name: "WhatsApp" });
  expect(screen.getByRole("tab", { name: "Telegram" })).toHaveAttribute("aria-selected", "true");
  fireEvent.click(wa);
  expect(wa).toHaveAttribute("aria-selected", "true");
  expect(screen.getByTestId("howto-wa-step-1")).toBeInTheDocument();
  expect(screen.queryByTestId("howto-step-1")).toBeNull();
});
