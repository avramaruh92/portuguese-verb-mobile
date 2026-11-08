import { sentenceParts } from "../src/quiz/sentenceParts";
import type { SentenceSlot } from "../src/sentences/types";

const slot = (before: string, after: string): SentenceSlot => ({
  before,
  after,
  translation: "t",
});

describe("sentenceParts", () => {
  it("splits into before, form, after", () => {
    expect(
      sentenceParts(
        { before: "Eu ", after: " português.", translation: "I speak Portuguese." },
        "falo",
      ),
    ).toEqual({ before: "Eu ", form: "falo", after: " português." });
  });

  it("preserves leading and trailing whitespace", () => {
    const r = sentenceParts(slot("  Ontem, eu  ", "  cedo.  "), "falo");
    expect(r.before).toBe("  Ontem, eu  ");
    expect(r.before.length).toBe(13);
    expect(r.after).toBe("  cedo.  ");
    expect(r.after.length).toBe(9);
  });

  it("does not normalise Unicode", () => {
    const decomposed = "Nós é ";
    const r = sentenceParts(slot(decomposed, "."), "estávamos");
    expect(r.before).toBe(decomposed);
    expect(r.before.length).toBe(decomposed.length);
    expect(r.form).toBe("estávamos");
  });

  it("returns the form argument, not text derived from the sentence", () => {
    expect(sentenceParts(slot("Eu falei ", "."), "falo").form).toBe("falo");
  });

  it("has exactly the keys before, form, after", () => {
    expect(Object.keys(sentenceParts(slot("a", "b"), "c")).sort()).toEqual([
      "after",
      "before",
      "form",
    ]);
  });
});
