// Provenance (D-03): __tests__/fixtures/content-verbs-v1.2.sample.json is copied
// byte-for-byte from ../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json,
// last changed in backend commit 7a97fe1.
//   sha256: d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f
//   size:   444,831 bytes
// Live parity is semantic and lives in `npm run preflight` (D-05/D-06); Jest stays
// offline. To update: re-copy the fixture, re-pin the hash and size constants below.
import crypto from "crypto";
import fs from "fs";
import path from "path";

import { fetchRemoteVerbs } from "../src/dataset/remote";
import { SUBJECTS, TENSES } from "../src/dataset/types";
import { validateDataset } from "../src/dataset/validate";
import { LearningContentSchema } from "../src/learning/schema";
import { composeSentence, getSentence } from "../src/sentences/lookup";
import { parseSentences } from "../src/sentences/schema";

// Whole-word match with a Unicode letter boundary (the join rule: the
// conjugated word is never inside the slot).
function containsWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, "u").test(text);
}

const PINNED_SHA256 = "d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f";
const PINNED_BYTES = 444831;

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Fixture = {
  verbs: { verb: string; conjugations: Record<string, Record<string, string>> }[];
  learning: unknown;
  sentences: Json;
};

const fixtureBytes = fs.readFileSync(
  path.join(__dirname, "fixtures/content-verbs-v1.2.sample.json"),
);
const fixture = JSON.parse(fixtureBytes.toString("utf-8")) as Fixture;

function cloneFixture(): Fixture {
  return JSON.parse(fixtureBytes.toString("utf-8")) as Fixture;
}

async function withFetch<T>(payload: unknown, fn: () => Promise<T>): Promise<T> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => payload,
  }) as unknown as typeof fetch;
  try {
    return await fn();
  } finally {
    globalThis.fetch = originalFetch;
    jest.clearAllMocks();
  }
}

// Independent walk of the raw block, counting well-formed leaves for known keys.
function countLeaves(verbs: Json): number {
  let n = 0;
  for (const tenses of Object.values(verbs)) {
    for (const t of TENSES) {
      for (const s of SUBJECTS) {
        if (tenses?.[t]?.[s]) n++;
      }
    }
  }
  return n;
}

function parsedLeafCount(sentences: ReturnType<typeof parseSentences>): number {
  return sentences ? countLeaves(sentences.verbs) : 0;
}

describe("backend v1.2 contract fixture", () => {
  it("is pinned by sha256 and byte length (fails CI on silent drift)", () => {
    expect(crypto.createHash("sha256").update(fixtureBytes).digest("hex")).toBe(PINNED_SHA256);
    expect(fixtureBytes.length).toBe(PINNED_BYTES);
  });

  it("has top-level keys verbs, learning, sentences and sentences version 1", () => {
    expect(Object.keys(fixture)).toEqual(["verbs", "learning", "sentences"]);
    expect(fixture.sentences.version).toBe(1);
  });

  it("validateDataset and LearningContentSchema accept the fixture", () => {
    const { valid, errors } = validateDataset(fixture.verbs);
    expect(valid).toBe(true);
    expect(errors).toEqual([]);
    expect(LearningContentSchema.safeParse(fixture.learning).success).toBe(true);
  });

  it("parseSentences keeps every leaf of the clean fixture", () => {
    const parsed = parseSentences(fixture.sentences);
    expect(parsed).toBeDefined();
    const expected = countLeaves(fixture.sentences.verbs);
    expect(expected).toBeGreaterThan(0);
    expect(parsedLeafCount(parsed)).toBe(expected);
    expect(parsed).toEqual(fixture.sentences);
  });

  it("fetchRemoteVerbs returns verbs, learning and sentences", async () => {
    const result = await withFetch(fixture, () => fetchRemoteVerbs());
    expect(result.verbs).toHaveLength(fixture.verbs.length);
    expect(result.learning).toBeDefined();
    expect(result.sentences).toEqual(parseSentences(fixture.sentences));
  });

  it.each([
    ["falar", "present_indicative", "eu", "falo", "Hoje em dia, eu falo português com o vizinho."],
    ["pôr", "present_indicative", "eu", "ponho", "Atualmente, eu ponho o livro na mesa."],
    ["pôr", "preterite", "ele_ela", "pôs", "No mês passado, a Inês pôs fotografias no quarto."],
  ] as const)("join rule composes %s/%s/%s to a literal sentence", (name, t, s, conj, sentence) => {
    const verb = fixture.verbs.find((v) => v.verb === name);
    expect(verb).toBeDefined();
    expect(verb!.conjugations[t]![s]).toBe(conj);
    const slot = getSentence(parseSentences(fixture.sentences), name, t, s);
    expect(slot).toBeDefined();
    expect(composeSentence(slot!, conj)).toBe(sentence);
  });

  it("no slot contains its conjugated form as a whole word", () => {
    const parsed = parseSentences(fixture.sentences)!;
    let checked = 0;
    for (const [name, tenses] of Object.entries(parsed.verbs)) {
      const verb = fixture.verbs.find((v) => v.verb === name);
      expect(verb).toBeDefined();
      for (const t of TENSES) {
        for (const s of SUBJECTS) {
          const slot = tenses[t]?.[s];
          if (!slot) continue;
          checked++;
          const conj = verb!.conjugations[t]![s]!;
          expect(containsWord(slot.before, conj)).toBe(false);
          expect(containsWord(slot.after, conj)).toBe(false);
        }
      }
    }
    expect(checked).toBe(countLeaves(fixture.sentences.verbs));
  });

  it("every parsed slot can be joined against the fixture's own verbs", () => {
    const parsed = parseSentences(fixture.sentences)!;
    for (const [name, tenses] of Object.entries(parsed.verbs)) {
      const verb = fixture.verbs.find((v) => v.verb === name);
      expect(verb).toBeDefined();
      for (const t of TENSES) {
        for (const s of SUBJECTS) {
          if (!tenses[t]?.[s]) continue;
          const conj = verb!.conjugations[t]?.[s];
          expect(typeof conj).toBe("string");
          expect((conj as string).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("frozen v0.4 fixture still parses with sentences undefined (D-02)", async () => {
    const v04 = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures/content-verbs-v0.4.sample.json"), "utf-8"),
    );
    const result = await withFetch(v04, () => fetchRemoteVerbs());
    expect(result.verbs).toHaveLength(50);
    expect(result.learning).toBeDefined();
    expect(result.sentences).toBeUndefined();
  });
});

describe("sparse and malformed sentences built from v1.2 clones (D-10)", () => {
  const total = countLeaves(fixture.sentences.verbs);

  async function run(mutate: (c: Fixture) => void) {
    const c = cloneFixture();
    mutate(c);
    const result = await withFetch(c, () => fetchRemoteVerbs());
    // success criterion 1: verbs and learning survive every shape
    expect(result.verbs).toHaveLength(fixture.verbs.length);
    expect(result.learning).toBeDefined();
    return result;
  }

  it("target verbs exist in the fixture", () => {
    for (const name of ["falar", "pôr", "ser"]) {
      expect(fixture.sentences.verbs[name]).toBeDefined();
    }
  });

  it("missing slot makes only that slot ineligible", async () => {
    const r = await run((c) => {
      delete c.sentences.verbs.falar.present_indicative.eu;
    });
    expect(getSentence(r.sentences, "falar", "present_indicative", "eu")).toBeUndefined();
    expect(getSentence(r.sentences, "falar", "present_indicative", "tu")).toBeDefined();
    expect(parsedLeafCount(r.sentences)).toBe(total - 1);
  });

  it("missing tense drops only that tense", async () => {
    const r = await run((c) => {
      delete c.sentences.verbs.falar.preterite;
    });
    for (const s of SUBJECTS) {
      expect(getSentence(r.sentences, "falar", "preterite", s)).toBeUndefined();
    }
    expect(getSentence(r.sentences, "falar", "present_indicative", "eu")).toBeDefined();
  });

  it("missing verb drops only that verb but keeps it in verbs", async () => {
    const r = await run((c) => {
      delete c.sentences.verbs["pôr"];
    });
    for (const t of TENSES) {
      for (const s of SUBJECTS) {
        expect(getSentence(r.sentences, "pôr", t, s)).toBeUndefined();
      }
    }
    expect(getSentence(r.sentences, "falar", "present_indicative", "eu")).toBeDefined();
    expect(fixture.verbs.some((v) => v.verb === "pôr")).toBe(true);
  });

  it("sentences key removed gives undefined", async () => {
    const r = await run((c) => {
      delete (c as Partial<Fixture>).sentences;
    });
    expect(r.sentences).toBeUndefined();
  });

  it("version 2 gives undefined", async () => {
    const r = await run((c) => {
      c.sentences.version = 2;
    });
    expect(r.sentences).toBeUndefined();
  });

  it("verbs array, null and string sentences give undefined", async () => {
    const a = await run((c) => {
      c.sentences.verbs = [];
    });
    expect(a.sentences).toBeUndefined();
    const b = await run((c) => {
      (c as Json).sentences = null;
    });
    expect(b.sentences).toBeUndefined();
    const d = await run((c) => {
      (c as Json).sentences = "x";
    });
    expect(d.sentences).toBeUndefined();
  });

  it("corrupt leaves drop exactly those slots", async () => {
    const r = await run((c) => {
      c.sentences.verbs.falar.present_indicative.eu.before = 5;
      delete c.sentences.verbs.falar.present_indicative.tu.translation;
    });
    expect(getSentence(r.sentences, "falar", "present_indicative", "eu")).toBeUndefined();
    expect(getSentence(r.sentences, "falar", "present_indicative", "tu")).toBeUndefined();
    expect(getSentence(r.sentences, "falar", "present_indicative", "ele_ela")).toBeDefined();
    expect(parsedLeafCount(r.sentences)).toBe(total - 2);
  });

  it("NFD leaf is dropped, siblings intact", async () => {
    const r = await run((c) => {
      c.sentences.verbs.falar.present_indicative.nos.after = "ação".normalize("NFD");
    });
    expect(getSentence(r.sentences, "falar", "present_indicative", "nos")).toBeUndefined();
    expect(getSentence(r.sentences, "falar", "present_indicative", "eu")).toBeDefined();
  });

  it("extra leaf field is stripped and unknown tense is ignored", async () => {
    const r = await run((c) => {
      c.sentences.verbs.falar.present_indicative.eu.audio = "x";
      c.sentences.verbs.falar.pluperfect = c.sentences.verbs.falar.preterite;
    });
    const slot = getSentence(r.sentences, "falar", "present_indicative", "eu");
    expect(slot).toBeDefined();
    expect(Object.keys(slot!).sort()).toEqual(["after", "before", "translation"]);
    expect(Object.keys(r.sentences!.verbs.falar!)).not.toContain("pluperfect");
  });

  it("every leaf replaced with {} gives undefined", async () => {
    const r = await run((c) => {
      for (const tenses of Object.values(c.sentences.verbs) as Json[]) {
        for (const bySubject of Object.values(tenses) as Json[]) {
          for (const s of Object.keys(bySubject)) bySubject[s] = {};
        }
      }
    });
    expect(r.sentences).toBeUndefined();
  });
});
