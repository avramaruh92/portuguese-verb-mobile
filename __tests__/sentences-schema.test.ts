import { parseSentences } from "../src/sentences/schema";

const slot = { before: "Eu ", after: " português.", translation: "I speak Portuguese." };

function block(verbs: unknown): unknown {
  return { version: 1, verbs };
}

describe("parseSentences", () => {
  it.each([undefined, null, "x", 5, [], true])("returns undefined for non-object %p", (input) => {
    expect(parseSentences(input)).toBeUndefined();
  });

  it.each([
    { version: 2, verbs: {} },
    { version: "1", verbs: {} },
    { verbs: {} },
    { version: 1, verbs: [] },
    { version: 1, verbs: null },
    { version: 1, verbs: "x" },
  ])("returns undefined for bad envelope %p", (input) => {
    expect(parseSentences(input)).toBeUndefined();
  });

  it("parses a valid block", () => {
    const s2 = { before: "", after: " bem.", translation: "You speak well." };
    const raw = block({
      falar: { present_indicative: { eu: slot, tu: s2 }, preterite: { eu: slot } },
      comer: { future: { voces: s2 } },
    });
    expect(parseSentences(raw)).toEqual(raw);
  });

  it("drops only malformed slots", () => {
    const raw = block({
      falar: {
        present_indicative: {
          eu: slot,
          tu: { ...slot, before: 5 },
          nos: { before: "a", after: "b" },
        },
      },
    });
    expect(parseSentences(raw)).toEqual(block({ falar: { present_indicative: { eu: slot } } }));
  });

  it("drops empty translation but keeps empty before/after", () => {
    const ok = { before: "", after: "", translation: "t" };
    const raw = block({ falar: { present_indicative: { eu: ok, tu: { ...ok, translation: "" } } } });
    expect(parseSentences(raw)).toEqual(block({ falar: { present_indicative: { eu: ok } } }));
  });

  it("drops non-NFC slots", () => {
    const nfd = { ...slot, before: "ação".normalize("NFD") };
    const raw = block({ falar: { present_indicative: { eu: slot, tu: nfd } } });
    expect(parseSentences(raw)).toEqual(block({ falar: { present_indicative: { eu: slot } } }));
  });

  it("strips extra leaf fields", () => {
    const raw = block({ falar: { present_indicative: { eu: { ...slot, audio: "x" } } } });
    const out = parseSentences(raw)!;
    expect(Object.keys(out.verbs.falar!.present_indicative!.eu!).sort()).toEqual([
      "after",
      "before",
      "translation",
    ]);
  });

  it("ignores unknown tense and subject keys", () => {
    const raw = block({
      falar: { pluperfect: { eu: slot }, present_indicative: { vos: slot, eu: slot } },
    });
    expect(parseSentences(raw)).toEqual(block({ falar: { present_indicative: { eu: slot } } }));
  });

  it("skips verbs whose tense map is not a plain object", () => {
    const raw = block({ falar: "nope", comer: [], beber: { future: { eu: slot } } });
    expect(parseSentences(raw)).toEqual(block({ beber: { future: { eu: slot } } }));
  });

  it("does not pollute prototypes via __proto__ keys", () => {
    const leaf = JSON.stringify(slot);
    const raw = JSON.parse(
      `{"version":1,"verbs":{"__proto__":{"present_indicative":{"eu":${leaf}}},"falar":{"present_indicative":{"eu":${leaf}}}}}`,
    );
    const out = parseSentences(raw)!;
    expect(({} as Record<string, unknown>).present_indicative).toBeUndefined();
    expect(out.verbs.falar).toBeDefined();
    expect(Object.keys(out.verbs)).toEqual(["falar"]);
  });

  it("returns undefined when all slots invalid", () => {
    expect(
      parseSentences(block({ falar: { present_indicative: { eu: { before: 1 } } } })),
    ).toBeUndefined();
  });

  it("fails open when normalize throws", () => {
    const original = String.prototype.normalize;
    String.prototype.normalize = function () {
      throw new Error("boom");
    };
    try {
      const raw = block({ falar: { present_indicative: { eu: slot } } });
      expect(parseSentences(raw)).toEqual(raw);
    } finally {
      String.prototype.normalize = original;
    }
  });

  it("does not mutate input", () => {
    const raw = block({ falar: { present_indicative: { eu: slot, tu: { before: 1 } } } });
    const copy = JSON.parse(JSON.stringify(raw));
    parseSentences(raw);
    expect(raw).toEqual(copy);
  });
});
