import { api } from "./client";
test("sends csrf header and parses error code", async () => {
  document.cookie = "csrftoken=abc";
  const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: "busy" }), { status: 429 }));
  vi.stubGlobal("fetch", f);
  await expect(api("/uploads", { method: "POST" })).rejects.toMatchObject({ status: 429, code: "busy" });
  expect(f.mock.calls[0][0]).toBe("/api/uploads");
  expect(f.mock.calls[0][1].headers["X-CSRFToken"]).toBe("abc");
});
