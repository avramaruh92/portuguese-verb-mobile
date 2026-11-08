// Phase 41 QMIX-01..05: blank eligibility, leak check, same-verb distractors.
import fs from "fs";
import path from "path";

import type { Subject, Tense, Verb } from "../src/dataset/types";
import { SUBJECTS, TENSES } from "../src/dataset/types";
import {
  blankDistractorCandidates,
  generate,
  isBlankEligible,
  leakTokens,
  pickBlankDistractors,
  selectQuizTriples,
  slotLeaksAnswer,
} from "../src/quiz/engine";
import { score } from "../src/quiz/scoring";
import { InsufficientVerbsError } from "../src/quiz/types";
import type { GenerateOptions, Triple } from "../src/quiz/types";
import { getSentence } from "../src/sentences/lookup";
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

  it("detects a hyphenated (clitic) correct form by token sequence (WR-02)", () => {
    expect(slotLeaksAnswer(slotOf("Ele ", " e lembra-se bem."), "lembra-se")).toBe(true);
    expect(slotLeaksAnswer(slotOf("Ele lembra-se ", "."), "lembra-se")).toBe(true);
    // tokens present but not adjacent / in order: no leak
    expect(slotLeaksAnswer(slotOf("Ele lembra ", " que se foi."), "lembra-se")).toBe(false);
    expect(slotLeaksAnswer(slotOf("Se ", " lembra."), "lembra-se")).toBe(false);
  });

  it("detects a two-word correct form by token sequence (WR-02)", () => {
    expect(slotLeaksAnswer(slotOf("Eu ", " e ainda hei de ir."), "hei de")).toBe(true);
    expect(slotLeaksAnswer(slotOf("Eu hei ", " de ir."), "hei de")).toBe(false);
  });

  it("detects a leak when the sentence or form is NFD-encoded (WR-02)", () => {
    const nfdAfter = " e está aqui.".normalize("NFD");
    expect(nfdAfter).not.toBe(" e está aqui.");
    expect(slotLeaksAnswer(slotOf("Ele ", nfdAfter), "está")).toBe(true);
    expect(slotLeaksAnswer(slotOf("Ele ", " e está aqui."), "está".normalize("NFD"))).toBe(true);
    // still accent-exact after normalization
    expect(slotLeaksAnswer(slotOf("Ele ", " esta aqui.".normalize("NFD")), "está")).toBe(false);
  });

  it("does not mutate the slot strings when comparing (WR-02)", () => {
    const after = " e está aqui.".normalize("NFD");
    const slot = slotOf("Ele ", after);
    slotLeaksAnswer(slot, "está");
    expect(slot.after).toBe(after);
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

  it("true for a tied-form slot (D-09) without calling Math.random", () => {
    // isBlankEligible takes no RNG parameter; this guards against a hidden
    // Math.random call creeping into eligibility (IN-05).
    const randomSpy = jest.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("isBlankEligible must not consume randomness");
    });
    try {
      for (const v of verbs) {
        const tied =
          v.conjugations.imperfect.eu === v.conjugations.imperfect.ele_ela;
        const slot = sentences.verbs[v.verb]?.imperfect?.eu;
        if (!tied || !slot) continue;
        const got = isBlankEligible({ verb: v.verb, tense: "imperfect", subject: "eu" }, v, sentences);
        if (got) {
          expect(got).toBe(slot);
          expect(randomSpy).not.toHaveBeenCalled();
          return;
        }
      }
    } finally {
      randomSpy.mockRestore();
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

const key = (t: Triple) => `${t.verb}|${t.tense}|${t.subject}`;
const triple = (verb: string, n: number): Triple => ({
  verb,
  tense: TENSES[n % 4]!,
  subject: SUBJECTS[Math.floor(n / 4) % 6]!,
});

// Trimmed sentences: keep slots only for the listed triples (deep clone, re-parse).
function trimmed(keep: (v: string, t: Tense, s: Subject) => boolean): Sentences {
  const clone = JSON.parse(JSON.stringify(raw.sentences)) as {
    verbs: Record<string, Record<string, Record<string, unknown>>>;
  };
  for (const [v, byT] of Object.entries(clone.verbs)) {
    for (const [t, byS] of Object.entries(byT)) {
      for (const sub of Object.keys(byS)) {
        if (!keep(v, t as Tense, sub as Subject)) delete byS[sub];
      }
    }
  }
  return parseSentences(clone) as Sentences;
}

describe("selectQuizTriples (QMIX-05, D-05)", () => {
  const pool = verbs.flatMap((v) =>
    TENSES.flatMap((t) => SUBJECTS.map((s) => ({ verb: v.verb, tense: t, subject: s }))),
  );

  it("picks 5 distinct-verb blanks when >= 5 verbs eligible", () => {
    const eligible = pool.slice(0, 120);
    for (let seed = 1; seed <= 50; seed++) {
      const { blanks, standards } = selectQuizTriples(pool, eligible, mulberry32(seed));
      expect(blanks).toHaveLength(5);
      expect(new Set(blanks.map((b) => b.verb)).size).toBe(5);
      expect(standards).toHaveLength(5);
      const keys = new Set([...blanks, ...standards].map(key));
      expect(keys.size).toBe(10);
      for (const b of blanks) expect(eligible.map(key)).toContain(key(b));
    }
  });

  it("relaxes verb distinctness: 8 triples on 3 verbs -> 5 blanks covering all 3", () => {
    const eligible = [
      ...[0, 1, 2].map((n) => triple("a", n)),
      ...[0, 1, 2].map((n) => triple("b", n)),
      ...[0, 1].map((n) => triple("c", n)),
    ];
    const bigPool = [...eligible, ...Array.from({ length: 12 }, (_, i) => triple("d", i))];
    for (let seed = 1; seed <= 30; seed++) {
      const { blanks, standards } = selectQuizTriples(bigPool, eligible, mulberry32(seed));
      expect(blanks).toHaveLength(5);
      expect(new Set(blanks.map((b) => b.verb))).toEqual(new Set(["a", "b", "c"]));
      expect(new Set(blanks.map(key)).size).toBe(5);
      expect(standards).toHaveLength(5);
    }
  });

  it("2 eligible triples on one verb -> 2 blanks, 8 standards", () => {
    const eligible = [triple("a", 0), triple("a", 1)];
    const bigPool = [...eligible, ...Array.from({ length: 12 }, (_, i) => triple("d", i))];
    const { blanks, standards } = selectQuizTriples(bigPool, eligible, mulberry32(3));
    expect(blanks).toHaveLength(2);
    expect(standards).toHaveLength(8);
  });
});

describe("mix generation (QMIX-01, QMIX-02, D-03, D-04)", () => {
  const optionSets: GenerateOptions[] = [
    { tenses: [...TENSES], verbMode: "mixed" },
    { tenses: ["preterite", "imperfect"], verbMode: "regular_only" },
    { tenses: ["present_indicative"], verbMode: "irregular_only" },
  ];

  it.each(optionSets.map((o, i) => [i, o] as const))("option set %i over 200 seeds", (_i, opts) => {
    const blankIdx = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      const session = generate(opts, mulberry32(seed), verbs, sentences);
      const qs = session.questions;
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map(key)).size).toBe(10);
      const blanks = qs.filter((q) => q.questionType === "fill_in_the_blank");
      expect(blanks).toHaveLength(5);
      expect(new Set(blanks.map((b) => b.verb)).size).toBe(5);
      qs.forEach((q, i) => {
        if (q.questionType === "fill_in_the_blank") blankIdx.add(i);
      });
      for (const q of qs) {
        expect(opts.tenses).toContain(q.tense);
        const v = verbs.find((x) => x.verb === q.verb)!;
        if (opts.verbMode === "regular_only") expect(v.isIrregular).toBe(false);
        if (opts.verbMode === "irregular_only") expect(v.isIrregular).toBe(true);
        const slot = getSentence(sentences, q.verb, q.tense, q.subject);
        if (q.questionType === "fill_in_the_blank") {
          expect(q.sentence).toBe(slot);
          expect(q.correctAnswer).toBe(v.conjugations[q.tense][q.subject]);
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.choices.filter((c) => c === q.correctAnswer)).toHaveLength(1);
          const own = new Set(TENSES.flatMap((t) => SUBJECTS.map((s) => v.conjugations[t][s])));
          for (const c of q.choices) expect(own.has(c)).toBe(true);
          expect(slotLeaksAnswer(q.sentence, q.correctAnswer)).toBe(false);
        } else {
          expect("sentence" in q).toBe(true);
          expect(q.sentence).toBe(slot);
        }
      }
    }
    expect(blankIdx.size).toBeGreaterThan(5); // D-04: positions vary, not always 0-4
  });

  it("is deterministic under the same seed", () => {
    const a = generate(optionSets[0]!, mulberry32(9), verbs, sentences);
    const b = generate(optionSets[0]!, mulberry32(9), verbs, sentences);
    expect(a).toEqual(b);
  });

  it("still throws InsufficientVerbsError for a small pool with sentences", () => {
    expect(() =>
      generate({ tenses: ["future"], verbMode: "irregular_only" }, mulberry32(1), verbs.slice(0, 1), sentences),
    ).toThrow(InsufficientVerbsError);
  });
});

describe("degradation (QMIX-03)", () => {
  it("2 eligible slots -> 2 blanks + 8 standards, no throw", () => {
    const keep = new Set([
      `${verbs[0]!.verb}|present_indicative|eu`,
      `${verbs[1]!.verb}|present_indicative|tu`,
    ]);
    const few = trimmed((v, t, s) => keep.has(`${v}|${t}|${s}`));
    const opts: GenerateOptions = { tenses: [...TENSES], verbMode: "mixed" };
    const eligibleCount = [...keep].filter((k) => {
      const [v, t, s] = k.split("|") as [string, Tense, Subject];
      return isBlankEligible({ verb: v, tense: t, subject: s }, verbs.find((x) => x.verb === v)!, few);
    }).length;
    // Both kept slots are eligible and in the pool.
    expect(eligibleCount).toBe(2);
    // Exact count on every seed, not just an upper bound (IN-05).
    for (let seed = 1; seed <= 20; seed++) {
      const qs = generate(opts, mulberry32(seed), verbs, few).questions;
      expect(qs).toHaveLength(10);
      expect(qs.filter((q) => q.questionType === "fill_in_the_blank")).toHaveLength(eligibleCount);
    }
  });
});

describe("mixed session scoring (QMIX-06)", () => {
  it("scores 10/10 with correct answers and 0/10 with nulls", () => {
    const opts: GenerateOptions = { tenses: [...TENSES], verbMode: "mixed" };
    for (let seed = 1; seed <= 20; seed++) {
      const session = generate(opts, mulberry32(seed), verbs, sentences);
      expect(score(session, session.questions.map((q) => q.correctAnswer))).toEqual({
        correct: 10,
        total: 10,
      });
      expect(score(session, session.questions.map(() => null))).toEqual({ correct: 0, total: 10 });
    }
  });
});
