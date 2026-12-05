import { vi } from "vitest";

vi.mock("html-to-image", () => ({ toPng: vi.fn(async () => "data:image/png;base64,iVBORw0KGgo=") }));
import { toPng } from "html-to-image";
import { exportImage } from "./exportImage";

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("renders at pixelRatio 1 and downloads when sharing files is unavailable", async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const node = document.createElement("div");
  await exportImage(node, "a.png");
  expect(toPng).toHaveBeenCalledWith(node, { pixelRatio: 1, cacheBust: true, width: 1080, height: 1920 });
  expect(click).toHaveBeenCalledTimes(1);
});

test("uses navigator.share with the file when canShare allows", async () => {
  const share = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, canShare: () => true, share });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await exportImage(document.createElement("div"), "a.png");
  expect(share).toHaveBeenCalledTimes(1);
  const arg = (share.mock.calls[0] as unknown[])[0] as { files: File[] };
  expect(arg.files[0].name).toBe("a.png");
  expect(click).not.toHaveBeenCalled();
});
