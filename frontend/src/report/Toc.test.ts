import { describe, expect, it } from "vitest";
import { pickActive } from "./Toc";

describe("pickActive", () => {
  const line = 100;
  it("defaults to the fallback at the top of the page", () => {
    expect(pickActive([["a", 400], ["b", 900], ["c", 1500]], line, "a")).toBe("a");
  });
  it("picks the last section whose top crossed the line", () => {
    expect(pickActive([["a", -800], ["b", 40], ["c", 600]], line, "a")).toBe("b");
    expect(pickActive([["a", -2000], ["b", -900], ["c", -10]], line, "a")).toBe("c");
  });
  it("skips sections that are not mounted", () => {
    expect(pickActive([["a", -500], ["b", null], ["c", 50]], line, "a")).toBe("c");
    expect(pickActive([["a", null], ["b", null]], line, "a")).toBe("a");
  });
});
