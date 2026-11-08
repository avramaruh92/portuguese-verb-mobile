import fs from "fs";
import path from "path";

import { buildAnnouncement } from "../src/quiz/announce";

const slot = { before: "Eu ", after: " português.", translation: "I speak Portuguese." };

describe("buildAnnouncement", () => {
  it("wrong with sentence", () => {
    expect(buildAnnouncement({ correct: false, correctAnswer: "falo", sentence: slot })).toBe(
      "Incorrect. The answer is falo. Example: Eu falo português. I speak Portuguese.",
    );
  });

  it("correct with sentence still speaks the form", () => {
    expect(buildAnnouncement({ correct: true, correctAnswer: "falo", sentence: slot })).toBe(
      "Correct! falo. Example: Eu falo português. I speak Portuguese.",
    );
  });

  it("wrong without sentence", () => {
    expect(buildAnnouncement({ correct: false, correctAnswer: "falo", sentence: undefined })).toBe(
      "Incorrect. The answer is falo.",
    );
  });

  it("correct without sentence", () => {
    expect(buildAnnouncement({ correct: true, correctAnswer: "falo", sentence: undefined })).toBe(
      "Correct! falo.",
    );
  });

  it("keeps accents byte-for-byte", () => {
    const before = "Nós éramos ";
    const out = buildAnnouncement({
      correct: false,
      correctAnswer: "estávamos",
      sentence: { before, after: " lá.", translation: "We were there." },
    });
    expect(out).toContain("estávamos");
    expect(out).toContain(before);
  });

  it("real fixture case falar/present_indicative/eu", () => {
    const f = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures", "content-verbs-v1.2.sample.json"), "utf-8"),
    );
    const s = f.sentences.verbs.falar.present_indicative.eu;
    expect(buildAnnouncement({ correct: false, correctAnswer: "falo", sentence: s })).toBe(
      "Incorrect. The answer is falo. Example: Hoje em dia, eu falo português com o vizinho. Nowadays, I speak Portuguese with my neighbour.",
    );
  });

  it("fixture-wide: single-space join, no extra punctuation", () => {
    // IN-04: typed via a small interface plus narrowing (no `any`), and asserts
    // invariants rather than re-building the string with buildAnnouncement's template.
    interface FixtureSlot {
      before: string;
      after: string;
      translation: string;
    }
    interface FixtureVerb {
      verb: string;
      conjugations: Record<string, Record<string, string>>;
    }
    const isRecord = (x: unknown): x is Record<string, unknown> =>
      typeof x === "object" && x !== null && !Array.isArray(x);
    const isSlot = (x: unknown): x is FixtureSlot =>
      isRecord(x) &&
      typeof x.before === "string" &&
      typeof x.after === "string" &&
      typeof x.translation === "string";

    const raw: unknown = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures", "content-verbs-v1.2.sample.json"), "utf-8"),
    );
    if (!isRecord(raw) || !Array.isArray(raw.verbs) || !isRecord(raw.sentences)) {
      throw new Error("unexpected fixture shape");
    }
    const isVerb = (x: unknown): x is FixtureVerb =>
      isRecord(x) && typeof x.verb === "string" && isRecord(x.conjugations);
    const verbs: FixtureVerb[] = raw.verbs.filter(isVerb);
    expect(verbs).toHaveLength(raw.verbs.length);
    const sentenceVerbs = raw.sentences.verbs;
    if (!isRecord(sentenceVerbs)) throw new Error("unexpected sentences shape");

    let count = 0;
    for (const [verb, tenses] of Object.entries(sentenceVerbs)) {
      const entry = verbs.find((v) => v.verb === verb);
      if (!entry) throw new Error(`missing verb ${verb}`);
      if (!isRecord(tenses)) throw new Error(`bad tenses for ${verb}`);
      for (const [tense, subjects] of Object.entries(tenses)) {
        if (!isRecord(subjects)) throw new Error(`bad subjects for ${verb}/${tense}`);
        for (const [subject, s] of Object.entries(subjects)) {
          if (!isSlot(s)) throw new Error(`bad slot ${verb}/${tense}/${subject}`);
          const form = entry.conjugations[tense]?.[subject];
          if (typeof form !== "string") throw new Error(`missing form ${verb}/${tense}/${subject}`);

          const out = buildAnnouncement({ correct: false, correctAnswer: form, sentence: s });
          const head = `Incorrect. The answer is ${form}. Example: `;
          const tail = ` ${s.translation}`;

          // Head and translation are joined by exactly one space each.
          expect(out.startsWith(head)).toBe(true);
          expect(out.endsWith(tail)).toBe(true);
          expect(out.endsWith(`  ${s.translation}`)).toBe(false);
          expect(out).not.toMatch(/ {2}/);

          // The example segment is before + form + after, with the form exactly
          // between the raw slot text (not searched for, since some forms also
          // occur as substrings elsewhere in the sentence).
          const example = out.slice(head.length, out.length - tail.length);
          expect(example.startsWith(s.before)).toBe(true);
          expect(example.endsWith(s.after)).toBe(true);
          expect(example.slice(s.before.length, example.length - s.after.length)).toBe(form);
          count++;
        }
      }
    }
    expect(count).toBeGreaterThan(0);
  });
});
