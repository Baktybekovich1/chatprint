import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import Reports from "./Reports";
import i18n from "../i18n";

const chats = [
  {
    id: 1, title: "Заяц", created_at: "2026-12-01T10:00:00Z",
    versions: [
      { id: "v2", status: "failed", created_at: "2026-12-04T10:00:00Z", message_count: null, first_date: null, last_date: null },
      { id: "v1", status: "done", created_at: "2026-12-01T10:00:00Z", message_count: 48213, first_date: "2024-01-05", last_date: "2026-11-30" },
    ],
  },
  {
    id: 2, title: "Работа", created_at: "2026-11-01T10:00:00Z",
    versions: [{ id: "v3", status: "processing", created_at: "2026-11-01T10:00:00Z", message_count: null, first_date: null, last_date: null }],
  },
];

function setup(list: unknown[] = chats) {
  document.cookie = "csrftoken=tok";
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    if (!init?.method || init.method === "GET") return new Response(JSON.stringify(list), { status: 200 });
    if (init.method === "PATCH") return new Response(JSON.stringify({ ...chats[0], title: "Зая" }), { status: 200 });
    return new Response(null, { status: 204 });
  });
  vi.stubGlobal("fetch", fetchMock);
  const router = createMemoryRouter(
    [{ path: "/reports", element: <Reports /> }, { path: "/upload", element: <div>upload page</div> }, { path: "/reports/:id", element: <div>report page</div> }],
    { initialEntries: ["/reports"] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, fetchMock };
}

beforeEach(async () => { await i18n.changeLanguage("ru"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test("renders both chats with version counts and an open link to the latest done version", async () => {
  setup();
  expect(await screen.findByText("Заяц")).toBeInTheDocument();
  expect(screen.getByText("Работа")).toBeInTheDocument();
  expect(screen.getByText(/^2 версии/)).toBeInTheDocument();
  const open = screen.getAllByRole("link", { name: "Открыть" });
  expect(open[0]).toHaveAttribute("href", "/reports/v1");
  expect(screen.getByRole("button", { name: "Открыть" })).toBeDisabled();
});

test("expanded versions show uploaded line with message count", async () => {
  setup();
  await screen.findByText("Заяц");
  fireEvent.click(screen.getAllByRole("button", { name: "Показать версии" })[0]);
  const date = new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", year: "numeric" }).format(new Date("2026-12-01T10:00:00Z"));
  const n = new Intl.NumberFormat("ru").format(48213);
  expect(screen.getByText(`Загружено ${date} · ${n} сообщений`.replace(/\s+/g, " "))).toBeInTheDocument();
  expect(screen.getByText("Ошибка")).toBeInTheDocument();
});

test("renaming sends PATCH with the new title on Enter", async () => {
  const { fetchMock } = setup();
  fireEvent.click(await screen.findByRole("button", { name: "Заяц" }));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Зая" } });
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => {
    const call = fetchMock.mock.calls.find(([, i]) => i?.method === "PATCH");
    expect(call?.[0]).toBe("/api/chats/1");
    expect(JSON.parse(call![1]!.body as string)).toEqual({ title: "Зая" });
  });
});

test("deleting a chat asks for confirmation then sends DELETE", async () => {
  const { fetchMock } = setup();
  await screen.findByText("Заяц");
  fireEvent.click(screen.getAllByRole("button", { name: "Удалить чат" })[0]);
  const dialog = screen.getByRole("dialog");
  expect(fetchMock.mock.calls.some(([, i]) => i?.method === "DELETE")).toBe(false);
  fireEvent.click(within(dialog).getByRole("button", { name: "Удалить" }));
  await waitFor(() => {
    const call = fetchMock.mock.calls.find(([, i]) => i?.method === "DELETE");
    expect(call?.[0]).toBe("/api/chats/1");
  });
});

test("empty list shows EmptyState with upload button", async () => {
  const { router } = setup([]);
  expect(await screen.findByText("Пока нет отчётов")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("link", { name: "Загрузить переписку" }));
  await waitFor(() => expect(router.state.location.pathname).toBe("/upload"));
});

test("empty title is blocked client-side and Escape cancels without a request", async () => {
  const { fetchMock } = setup();
  fireEvent.click(await screen.findByRole("button", { name: "Заяц" }));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "   " } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(await screen.findByRole("alert")).toHaveTextContent("Название должно быть от 1 до 200 символов");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(screen.getByRole("button", { name: "Заяц" })).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([, i]) => i?.method === "PATCH")).toBe(false);
});

test("server bad_title shows the translated error", async () => {
  const { fetchMock } = setup();
  fetchMock.mockImplementation(async (_u: string, init?: RequestInit) => {
    if (init?.method === "PATCH") return new Response(JSON.stringify({ code: "bad_title" }), { status: 400 });
    return new Response(JSON.stringify(chats), { status: 200 });
  });
  fireEvent.click(await screen.findByRole("button", { name: "Заяц" }));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Нов" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(await screen.findByRole("alert")).toHaveTextContent("Название должно быть от 1 до 200 символов");
});
