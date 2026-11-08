// Frozen output captured from HEAD 184d5f1 before the Phase 41 engine edit
// (QMIX-03, D-02). Never regenerate quiz-golden-legacy.json from a post-edit engine.
import fs from "fs";
import path from "path";

import { verbs as localVerbs } from "../src/dataset/verbs";
import type { Verb } from "../src/dataset/types";
import { generate } from "../src/quiz/engine";
import { getSentence } from "../src/sentences/lookup";
import { parseSentences } from "../src/sentences/schema";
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

describe("sentences threading on the legacy path (D-07, SENT-03)", () => {
  // Plan 41-03 replaces this expectation once the mix branch exists (the full
  // fixture is eligible and will produce blanks) - move it to a zero-eligible fixture then.
  it("attaches getSentence() without consuming RNG (fixture-A-seed1)", () => {
    const c = golden.cases.find((x) => x.id === "fixture-A-seed1");
    if (!c) throw new Error("fixture-A-seed1 missing from golden");
    const raw = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures", "content-verbs-v1.2.sample.json"), "utf8"),
    ) as { sentences: unknown };
    const sentences = parseSentences(raw.sentences);
    expect(sentences).toBeDefined();
    const counter = counting(mulberry32(c.seed));
    const session = generate(c.options, counter.random, verbsFor(c.verbSource), sentences);
    expect(counter.calls()).toBe(c.rngCalls);
    for (const q of session.questions) {
      expect(q.sentence).toBe(getSentence(sentences, q.verb, q.tense, q.subject));
    }
  });
});
