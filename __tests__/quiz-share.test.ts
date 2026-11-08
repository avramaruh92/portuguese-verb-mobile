import { score } from "../src/quiz/scoring";
import { buildShareMessage } from "../src/quiz/share";
import type { Question, QuizSession } from "../src/quiz/types";

function session(types: Question["questionType"][]): QuizSession {
  return {
    questions: types.map((t, i) => {
      const base = {
        verb: `v${i}`,
        tense: "present_indicative" as const,
        subject: "eu" as const,
        choices: ["a", "b", "c", "d"],
        correctAnswer: "a",
      };
      return t === "standard"
        ? { ...base, questionType: t, sentence: undefined }
        : {
            ...base,
            questionType: t,
            sentence: { before: "Eu ", after: ".", translation: "I x." },
          };
    }),
  };
}

describe("buildShareMessage", () => {
  it("builds message for a mid-range score", () => {
    expect(buildShareMessage(8, 10)).toBe(
      "I scored 8/10 on Lafa!",
    );
  });

  it("builds message for a zero score", () => {
    expect(buildShareMessage(0, 10)).toBe(
      "I scored 0/10 on Lafa!",
    );
  });

  it("builds message for a perfect score", () => {
    expect(buildShareMessage(10, 10)).toBe(
      "I scored 10/10 on Lafa!",
    );
  });

  it("share message is identical for mixed and all-standard sessions (QMIX-06, D-15)", () => {
    const answers = ["a", "a", "z"];
    const std = score(session(["standard", "standard", "standard"]), answers);
    const mix = score(session(["fill_in_the_blank", "standard", "fill_in_the_blank"]), answers);
    expect(buildShareMessage(mix.correct, mix.total)).toBe(
      buildShareMessage(std.correct, std.total),
    );
    expect(buildShareMessage(mix.correct, mix.total)).toBe("I scored 2/3 on Lafa!");
  });
});
