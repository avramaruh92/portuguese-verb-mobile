import { computeRevealScrollY } from "../src/quiz/revealScroll";

describe("computeRevealScrollY", () => {
  it("returns null when already visible", () => {
    expect(computeRevealScrollY({ scrollY: 0, viewportH: 600, blockY: 300, blockH: 200 })).toBeNull();
  });
  it("scrolls minimally when below the window", () => {
    expect(computeRevealScrollY({ scrollY: 0, viewportH: 600, blockY: 500, blockH: 300 })).toBe(200);
  });
  it("scrolls up when above the window", () => {
    expect(computeRevealScrollY({ scrollY: 400, viewportH: 600, blockY: 100, blockH: 200 })).toBe(100);
  });
  it("shows verdict top when block is taller than viewport", () => {
    expect(computeRevealScrollY({ scrollY: 0, viewportH: 400, blockY: 300, blockH: 500 })).toBe(300);
  });
  it("never returns a negative offset", () => {
    expect(computeRevealScrollY({ scrollY: 10, viewportH: 600, blockY: -5, blockH: 100 })).toBe(0);
  });
  it("ignores sub-1px changes", () => {
    expect(computeRevealScrollY({ scrollY: 200, viewportH: 600, blockY: 500, blockH: 300.5 })).toBeNull();
  });
  it("handles partially visible bottom", () => {
    expect(computeRevealScrollY({ scrollY: 100, viewportH: 600, blockY: 600, blockH: 200 })).toBe(200);
  });
});
