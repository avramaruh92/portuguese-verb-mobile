import fs from "fs";
import path from "path";

// Why: Setup and Results must scroll at the largest Dynamic Type (44-05 REL-02f
// FAIL, D-12), and font scaling must never be capped (gap-planning decision).
const REPO_ROOT = path.join(__dirname, "..");

function read(rel: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const isDir = entry.isSymbolicLink()
      ? fs.statSync(full).isDirectory()
      : entry.isDirectory();
    if (isDir) {
      out.push(...walk(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

const SCROLLVIEW_IMPORT = /import\s*\{[^}]*\bScrollView\b[^}]*\}\s*from\s*"react-native"/;

function countScrollViews(src: string): number {
  return src.split("<ScrollView").length - 1;
}

describe("Dynamic Type scroll guard (REL-02f)", () => {
  it("Setup imports and renders a ScrollView", () => {
    const src = read("app/index.tsx");
    expect(src).toMatch(SCROLLVIEW_IMPORT);
    expect(countScrollViews(src)).toBeGreaterThanOrEqual(1);
  });

  it("Results imports and renders a ScrollView in both branches", () => {
    const src = read("app/results.tsx");
    expect(src).toMatch(SCROLLVIEW_IMPORT);
    expect(countScrollViews(src)).toBeGreaterThanOrEqual(2);
  });

  it("no font-scaling cap anywhere in app/ or src/", () => {
    const needles = ["maxFontSizeMultiplier", "allowFontScaling={false}"];
    const offenders = ["app", "src"]
      .flatMap((d) => walk(path.join(REPO_ROOT, d)))
      .filter((f) => {
        const text = fs.readFileSync(f, "utf8");
        return needles.some((n) => text.includes(n));
      })
      .map((f) => path.relative(REPO_ROOT, f));
    expect(offenders).toEqual([]);
  });

  it.each(["app/index.tsx", "app/results.tsx"])(
    "%s keeps the safe-area bottom inset",
    (file) => {
      expect(read(file)).toContain("insets.bottom");
    },
  );
});
