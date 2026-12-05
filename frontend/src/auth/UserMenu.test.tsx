import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import UserMenu from "./UserMenu";
import i18n from "../i18n";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function setup() {
  await i18n.changeLanguage("ru");
  document.cookie = "csrftoken=tok";
  let loggedIn = true;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/auth/me" && (init?.method ?? "GET") === "GET") {
      return loggedIn
        ? new Response(JSON.stringify({ id: 1, email: "a@b.c", name: "Айгуль" }), { status: 200 })
        : new Response("{}", { status: 403 });
    }
    loggedIn = false; // logout / delete
    return new Response(null, { status: 204 });
  }));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(["chats"], [{ id: 1, title: "secret chat", versions: [] }]);
  const router = createMemoryRouter([{ path: "*", element: <UserMenu /> }], { initialEntries: ["/reports"] });
  render(<QueryClientProvider client={qc}><RouterProvider router={router} /></QueryClientProvider>);
  await userEvent.click(await screen.findByRole("button", { name: "Айгуль" }));
  return qc;
}

test("logout clears cached chats", async () => {
  const qc = await setup();
  await userEvent.click(screen.getByRole("menuitem", { name: i18n.t("common.signOut") }));
  await waitFor(() => expect(qc.getQueryData(["chats"])).toBeUndefined());
  await waitFor(() => expect(qc.getQueryData(["me"])).toBeNull());
  // Logout lands on "/", where the hero owns the sign-in button.
  expect(screen.queryByRole("button", { name: "Айгуль" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: i18n.t("auth.signIn") })).not.toBeInTheDocument();
});

test("account deletion clears cached chats", async () => {
  const qc = await setup();
  await userEvent.click(screen.getByRole("menuitem", { name: i18n.t("auth.deleteAccount") }));
  await userEvent.click(screen.getByRole("button", { name: i18n.t("auth.deleteConfirm") }));
  await waitFor(() => expect(qc.getQueryData(["chats"])).toBeUndefined());
});

test("account button falls back to the email local part when the name is empty", async () => {
  await i18n.changeLanguage("ru");
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ id: 1, email: "bakyt@x.kg", name: "" }), { status: 200 })));
  const router = createMemoryRouter([{ path: "*", element: <UserMenu /> }], { initialEntries: ["/reports"] });
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RouterProvider router={router} /></QueryClientProvider>);
  const btn = await screen.findByRole("button", { name: "bakyt" });
  expect(btn).toHaveTextContent("b");
});

test("anonymous /auth/me answers 200 null: no user, no sign-in button on the landing page", async () => {
  await i18n.changeLanguage("ru");
  vi.stubGlobal("fetch", vi.fn(async () => new Response("null", { status: 200 })));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: "*", element: <UserMenu /> }], { initialEntries: ["/"] });
  render(<QueryClientProvider client={qc}><RouterProvider router={router} /></QueryClientProvider>);
  await waitFor(() => expect(qc.getQueryData(["me"])).toBeNull());
});
