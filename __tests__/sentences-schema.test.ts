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

  describe("inherited-name verb keys (T-40-01)", () => {
    const KEYS = [
      "toString",
      "hasOwnProperty",
      "valueOf",
      "isPrototypeOf",
      "propertyIsEnumerable",
      "toLocaleString",
      "__defineGetter__",
    ];
    const leaf = JSON.stringify(slot);

    afterEach(() => {
      const proto = Object.prototype as unknown as Record<string, object>;
      for (const key of KEYS) {
        Reflect.deleteProperty(proto[key]!, "present_indicative");
        Reflect.deleteProperty(proto[key]!, "future");
      }
    });

    it.each(KEYS)("keeps %s as an own key without touching built-ins", (key) => {
      const raw = JSON.parse(
        `{"version":1,"verbs":{"${key}":{"present_indicative":{"eu":${leaf}},"future":{"tu":${leaf}}},"falar":{"present_indicative":{"eu":${leaf}}}}}`,
      );
      const out = parseSentences(raw)!;
      const builtin = (Object.prototype as unknown as Record<string, object>)[key]!;
      expect(Object.prototype.hasOwnProperty.call(builtin, "present_indicative")).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(builtin, "future")).toBe(false);
      expect(({} as Record<string, unknown>).present_indicative).toBeUndefined();
      expect(Object.prototype.hasOwnProperty.call(out.verbs, key)).toBe(true);
      expect(JSON.parse(JSON.stringify(out.verbs[key]))).toEqual({
        present_indicative: { eu: slot },
        future: { tu: slot },
      });
      expect(JSON.parse(JSON.stringify(out.verbs.falar))).toEqual({
        present_indicative: { eu: slot },
      });
    });

    it("builds null-prototype containers", () => {
      const out = parseSentences(block({ falar: { present_indicative: { eu: slot } } }))!;
      expect(Object.getPrototypeOf(out.verbs)).toBeNull();
      expect(Object.getPrototypeOf(out.verbs.falar)).toBeNull();
      expect(Object.getPrototypeOf(out.verbs.falar!.present_indicative)).toBeNull();
    });

    it("reads input tense and subject maps by own property only", () => {
      const inheritedTense = Object.create({ present_indicative: { eu: slot } });
      const inheritedSubject = { present_indicative: Object.create({ eu: slot }) };
      expect(parseSentences(block({ falar: inheritedTense }))).toBeUndefined();
      expect(parseSentences(block({ falar: inheritedSubject }))).toBeUndefined();
    });

    it("drops NFD verb keys and keeps NFC siblings (IN-01)", () => {
      const nfd = "pôr".normalize("NFD");
      const nfc = "pôr".normalize("NFC");
      const raw = block({
        [nfd]: { future: { eu: slot } },
        [nfc]: { future: { eu: slot } },
      });
      const out = parseSentences(raw)!;
      expect(Object.keys(out.verbs)).toEqual([nfc]);
    });
  });
});
