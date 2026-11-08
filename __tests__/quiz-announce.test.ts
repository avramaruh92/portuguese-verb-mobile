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
    const f = JSON.parse(
      fs.readFileSync(path.join(__dirname, "fixtures", "content-verbs-v1.2.sample.json"), "utf-8"),
    );
    let count = 0;
    for (const [verb, tenses] of Object.entries<any>(f.sentences.verbs)) { // eslint-disable-line @typescript-eslint/no-explicit-any
      const entry = f.verbs.find((v: { verb: string }) => v.verb === verb);
      if (!entry) throw new Error(`missing verb ${verb}`);
      for (const [tense, subjects] of Object.entries<any>(tenses)) { // eslint-disable-line @typescript-eslint/no-explicit-any
        for (const [subject, s] of Object.entries<any>(subjects)) { // eslint-disable-line @typescript-eslint/no-explicit-any
          const form: string = entry.conjugations[tense][subject];
          expect(buildAnnouncement({ correct: false, correctAnswer: form, sentence: s })).toBe(
            `Incorrect. The answer is ${form}. Example: ${s.before}${form}${s.after} ${s.translation}`,
          );
          count++;
        }
      }
    }
    expect(count).toBe(1200);
  });
});
