// Phase 41 QMIX-01..05: blank eligibility, leak check, same-verb distractors.
import fs from "fs";
import path from "path";

import type { Subject, Tense, Verb } from "../src/dataset/types";
import { SUBJECTS, TENSES } from "../src/dataset/types";
import {
  blankDistractorCandidates,
  isBlankEligible,
  leakTokens,
  pickBlankDistractors,
  slotLeaksAnswer,
} from "../src/quiz/engine";
import { parseSentences } from "../src/sentences/schema";
import type { Sentences } from "../src/sentences/types";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const raw = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "content-verbs-v1.2.sample.json"), "utf8"),
) as { verbs: Verb[]; sentences: unknown };
const verbs = raw.verbs;
const sentences = parseSentences(raw.sentences) as Sentences;

function allSlots() {
  const out: { verb: Verb; tense: Tense; subject: Subject; before: string; after: string }[] = [];
  for (const v of verbs) {
    for (const t of TENSES) {
      for (const s of SUBJECTS) {
        const slot = sentences.verbs[v.verb]?.[t]?.[s];
        if (slot) out.push({ verb: v, tense: t, subject: s, before: slot.before, after: slot.after });
      }
    }
  }
  return out;
}

function makeVerb(forms: (t: Tense, s: Subject) => string, formIndex?: Verb["formIndex"]): Verb {
  const conj = {} as Verb["conjugations"];
  for (const t of TENSES) {
    conj[t] = {} as Record<Subject, string>;
    for (const s of SUBJECTS) conj[t][s] = forms(t, s);
  }
  return { verb: "testar", translation: "to test", isIrregular: false, conjugations: conj, formIndex };
}

const slotOf = (before: string, after: string) => ({ before, after, translation: "x" });

describe("blank eligibility (QMIX-04)", () => {
  it("tokenizes with hyphen/apostrophe/punctuation splits, case-folded", () => {
    expect(leakTokens("Ele abre-o, d'água!")).toEqual(["ele", "abre", "o", "d", "água"]);
  });

  it("detects leaks case-insensitively", () => {
    expect(slotLeaksAnswer(slotOf("Eu ", " e abro a porta."), "abro")).toBe(true);
    expect(slotLeaksAnswer(slotOf("Eu ", " e Abro."), "abro")).toBe(true);
    expect(slotLeaksAnswer(slotOf("Eu ", " abre-o."), "abre")).toBe(true);
  });

  it("is accent-exact", () => {
    expect(slotLeaksAnswer(slotOf("Ele ", " esta aqui."), "está")).toBe(false);
    expect(slotLeaksAnswer(slotOf("Eu ", " por ti."), "pôr")).toBe(false);
  });

  it("matches the \\p{L} split on all fixture slots and finds zero leaks", () => {
    const slots = allSlots();
    expect(slots.length).toBe(1200);
    for (const sl of slots) {
      for (const text of [sl.before, sl.after]) {
        const expected = text
          .split(/[^\p{L}]+/u)
          .filter((t) => t.length > 0)
          .map((t) => t.toLowerCase());
        expect(leakTokens(text)).toEqual(expected);
      }
      expect(slotLeaksAnswer({ before: sl.before, after: sl.after, translation: "" }, sl.verb.conjugations[sl.tense][sl.subject])).toBe(false);
    }
  });

  it("false when no slot", () => {
    const v = verbs[0]!;
    const empty: Sentences = { version: 1, verbs: {} };
    expect(
      isBlankEligible({ verb: v.verb, tense: "present_indicative", subject: "eu" }, v, empty),
    ).toBeUndefined();
  });

  it("false when slot leaks", () => {
    const v = makeVerb((t, s) => (t === "present_indicative" && s === "eu" ? "testo" : `${t}${s}x`));
    const leaky: Sentences = {
      version: 1,
      verbs: { testar: { present_indicative: { eu: slotOf("Eu ", " testo bem.") } } },
    };
    expect(
      isBlankEligible({ verb: "testar", tense: "present_indicative", subject: "eu" }, v, leaky),
    ).toBeUndefined();
  });

  it("false for an all-collision verb", () => {
    const v = makeVerb(() => "igual");
    const s: Sentences = {
      version: 1,
      verbs: { testar: { present_indicative: { eu: slotOf("Eu ", " bem.") } } },
    };
    expect(
      isBlankEligible({ verb: "testar", tense: "present_indicative", subject: "eu" }, v, s),
    ).toBeUndefined();
  });

  it("true for a tied-form slot (D-09) without calling random", () => {
    for (const v of verbs) {
      const tied =
        v.conjugations.imperfect.eu === v.conjugations.imperfect.ele_ela;
      const slot = sentences.verbs[v.verb]?.imperfect?.eu;
      if (!tied || !slot) continue;
      const got = isBlankEligible({ verb: v.verb, tense: "imperfect", subject: "eu" }, v, sentences);
      if (got) {
        expect(got).toBe(slot);
        return;
      }
    }
    // no tied+eligible example in the fixture is acceptable only if none is tied
    const anyTied = verbs.some((v) => v.conjugations.imperfect.eu === v.conjugations.imperfect.ele_ela);
    expect(anyTied).toBe(false);
  });
});

describe("blank distractors (QMIX-04, D-10, D-11)", () => {
  it("returns 3 distinct same-verb forms excluding the answer", () => {
    const rnd = mulberry32(7);
    let checked = 0;
    for (const sl of allSlots()) {
      const triple = { verb: sl.verb.verb, tense: sl.tense, subject: sl.subject };
      if (!isBlankEligible(triple, sl.verb, sentences)) continue;
      const correct = sl.verb.conjugations[sl.tense][sl.subject];
      const d = pickBlankDistractors(sl.verb, sl.tense, sl.subject, rnd);
      const own = new Set(TENSES.flatMap((t) => SUBJECTS.map((s) => sl.verb.conjugations[t][s])));
      expect(d).toHaveLength(3);
      expect(d).not.toContain(correct);
      expect(new Set([correct, ...d]).size).toBe(4);
      for (const f of d) expect(own.has(f)).toBe(true);
      if (++checked >= 200) break;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("excludes forms whose formIndex covers the target (D-11)", () => {
    const base = makeVerb((t, s) => `${t}:${s}`);
    const covered = base.conjugations.present_indicative.tu;
    const v: Verb = {
      ...base,
      formIndex: { [covered]: [{ tense: "present_indicative", subject: "eu" }] },
    };
    const c = blankDistractorCandidates(v, "present_indicative", "eu");
    expect([...c.sameTense, ...c.otherTense]).not.toContain(covered);
    const plain = blankDistractorCandidates(base, "present_indicative", "eu");
    expect(plain.sameTense).toContain(covered);
  });

  it("ignores inherited formIndex keys (T-41-02)", () => {
    const v = makeVerb((t, s) => (t === "present_indicative" && s === "tu" ? "constructor" : `${t}:${s}`), {});
    const c = blankDistractorCandidates(v, "present_indicative", "eu");
    expect(c.sameTense).toContain("constructor");
  });

  it("prefers the paired tense when same-tense forms are short", () => {
    // present tense forms: all identical except eu -> sameTense empty after dedupe
    const v = makeVerb((t, s) => {
      if (t === "preterite" && s === "eu") return "PRET";
      if (t === "imperfect" && s === "eu") return "IMP";
      if (t === "future" && s === "eu") return "FUT";
      if (t === "present_indicative" && s === "eu") return "PRES";
      return `${t}:same`;
    });
    // preterite eu: sameTense = ["preterite:same"], otherTense order: IMP, then PRES/FUT
    const c = blankDistractorCandidates(v, "preterite", "eu");
    expect(c.sameTense).toEqual(["preterite:same"]);
    expect(c.otherTense[0]).toBe("IMP");
    for (let seed = 1; seed < 10; seed++) {
      const d = pickBlankDistractors(v, "preterite", "eu", mulberry32(seed));
      expect(d).toContain("IMP");
      expect(d).toHaveLength(3);
    }
  });

  it("throws when asked to pick on an ineligible verb", () => {
    const v = makeVerb(() => "igual");
    expect(() => pickBlankDistractors(v, "preterite", "eu", mulberry32(1))).toThrow();
  });
});
