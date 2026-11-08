// Frozen output captured from HEAD 184d5f1 before the Phase 41 engine edit
// (QMIX-03, D-02). Never regenerate quiz-golden-legacy.json from a post-edit engine.
import fs from "fs";
import path from "path";

import { verbs as localVerbs } from "../src/dataset/verbs";
import type { Subject, Tense, Verb } from "../src/dataset/types";
import { SUBJECTS, TENSES } from "../src/dataset/types";
import { generate, isBlankEligible } from "../src/quiz/engine";
import { getSentence } from "../src/sentences/lookup";
import type { Sentences } from "../src/sentences/types";
import type { GenerateOptions, Question } from "../src/quiz/types";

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

function counting(random: () => number) {
  let n = 0;
  return {
    random: () => {
      n++;
      return random();
    },
    calls: () => n,
  };
}

interface GoldenCase {
  id: string;
  verbSource: "local" | "fixture";
  options: GenerateOptions;
  seed: number;
  rngCalls: number;
  questions: Question[];
}

const golden = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "quiz-golden-legacy.json"), "utf8"),
) as { capturedFrom: string; cases: GoldenCase[] };

const fixtureVerbs = (
  JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", "content-verbs-v1.2.sample.json"), "utf8"),
  ) as { verbs: Verb[] }
).verbs;

function verbsFor(source: GoldenCase["verbSource"]): Verb[] {
  return source === "local" ? localVerbs : fixtureVerbs;
}

// Drops the embedded-sentence keys so the assertion works before and after the union lands.
function stripEmbedded(q: Question): Question {
  const { questionType: _t, sentence: _s, ...rest } = q as Question & {
    questionType?: unknown;
    sentence?: unknown;
  };
  return rest as Question;
}

describe("golden: legacy generate output (QMIX-03, D-02)", () => {
  it.each(golden.cases)("$id", (c) => {
    const counter = counting(mulberry32(c.seed));
    const session = generate(c.options, counter.random, verbsFor(c.verbSource));
    expect(session.questions.map(stripEmbedded)).toEqual(c.questions);
    expect(counter.calls()).toBe(c.rngCalls);
  });
});

describe("golden: sentences undefined shape (D-13)", () => {
  it.each(golden.cases)("$id", (c) => {
    const session = generate(c.options, mulberry32(c.seed), verbsFor(c.verbSource));
    for (const q of session.questions) {
      expect(q.questionType).toBe("standard");
      expect("sentence" in q).toBe(true);
      expect(q.sentence).toBeUndefined();
    }
  });
});

function buildSentences(
  source: Verb[],
  slotFor: (v: Verb, t: Tense, s: Subject) => { before: string; after: string } | undefined,
): Sentences {
  const out: Sentences = { version: 1, verbs: {} };
  for (const v of source) {
    for (const t of TENSES) {
      for (const s of SUBJECTS) {
        const sl = slotFor(v, t, s);
        if (!sl) continue;
        const byTense = (out.verbs[v.verb] ??= {});
        const bySubject = (byTense[t] ??= {});
        bySubject[s] = { ...sl, translation: "x" };
      }
    }
  }
  return out;
}

describe("golden: sentences present, zero eligible (D-02)", () => {
  // Every slot contains the correct form as a token, so every slot fails the D-08 leak check.
  const leakBySource = {
    local: buildSentences(localVerbs, (v, t, s) => ({
      before: "X ",
      after: " " + v.conjugations[t][s] + ".",
    })),
    fixture: buildSentences(fixtureVerbs, (v, t, s) => ({
      before: "X ",
      after: " " + v.conjugations[t][s] + ".",
    })),
  };

  it.each(golden.cases)("leak-injected: $id", (c) => {
    const sentences = leakBySource[c.verbSource];
    const counter = counting(mulberry32(c.seed));
    const session = generate(c.options, counter.random, verbsFor(c.verbSource), sentences);
    expect(session.questions.map(stripEmbedded)).toEqual(c.questions);
    expect(counter.calls()).toBe(c.rngCalls);
    for (const q of session.questions) {
      expect(q.questionType).toBe("standard");
      expect(q.sentence).toBe(getSentence(sentences, q.verb, q.tense, q.subject));
    }
    expect(session.questions.some((q) => q.sentence !== undefined)).toBe(true);
  });

  const outOfFilter = golden.cases.filter((c) => /-[BC]-/.test(c.id));
  it("out-of-filter set covers B and C for both sources", () => {
    expect(outOfFilter).toHaveLength(12);
  });

  it.each(outOfFilter)("out-of-filter: $id", (c) => {
    const source = verbsFor(c.verbSource);
    const isB = c.id.includes("-B-");
    const name = isB ? "ser" : "falar";
    const tense: Tense = "present_indicative";
    const sentences = buildSentences(source, (v, t) =>
      v.verb === name && t === tense ? { before: "Eu ", after: " bem." } : undefined,
    );
    const verb = source.find((v) => v.verb === name);
    // Sanity: the slots really are eligible for their own triples.
    if (verb) {
      expect(isBlankEligible({ verb: name, tense, subject: "eu" }, verb, sentences)).toBeDefined();
    }
    const counter = counting(mulberry32(c.seed));
    const session = generate(c.options, counter.random, source, sentences);
    expect(session.questions.map(stripEmbedded)).toEqual(c.questions);
    expect(counter.calls()).toBe(c.rngCalls);
    for (const q of session.questions) {
      expect(q.questionType).toBe("standard");
      expect(q.sentence).toBe(getSentence(sentences, q.verb, q.tense, q.subject));
      expect(q.sentence).toBeUndefined();
    }
  });
});
