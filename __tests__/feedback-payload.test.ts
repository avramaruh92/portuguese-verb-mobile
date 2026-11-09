import { buildFeedbackPayload } from "../src/feedback/payload";
import { feedbackPayloadSchema } from "../src/feedback/schema";
import { reasonLabels } from "../src/feedback/reasons";
import type { FeedbackReason } from "../src/feedback/types";
import { buildReportModalProps } from "../src/feedback/modalProps";
import type { BlankQuestion } from "../src/quiz/types";

const REASONS: FeedbackReason[] = [
  "wrong_answer",
  "typo",
  "confusing",
  "other",
];

const baseParams = {
  verb: "falar",
  tense: "present_indicative" as const,
  subject: "eu" as const,
  correctAnswer: "falo",
  selectedAnswer: "falas",
  appVersion: "1.0.0",
  platform: "ios" as const,
};

describe("buildFeedbackPayload", () => {
  REASONS.forEach((reason) => {
    it(`composes "<label>: <freeText>" message for reason=${reason} with free text`, () => {
      const payload = buildFeedbackPayload({
        ...baseParams,
        reason,
        freeText: "verb is misspelled",
      });
      expect(payload.message).toBe(
        `${reasonLabels[reason]}: verb is misspelled`,
      );
    });

    it(`composes label-only message for reason=${reason} with empty free text`, () => {
      const payload = buildFeedbackPayload({
        ...baseParams,
        reason,
        freeText: "",
      });
      expect(payload.message).toBe(reasonLabels[reason]);
    });

    it(`composes label-only message for reason=${reason} with whitespace-only free text`, () => {
      const payload = buildFeedbackPayload({
        ...baseParams,
        reason,
        freeText: "   ",
      });
      expect(payload.message).toBe(reasonLabels[reason]);
    });
  });

  it("trims free text before composing the message", () => {
    const payload = buildFeedbackPayload({
      ...baseParams,
      reason: "other",
      freeText: "  extra spaces  ",
    });
    expect(payload.message).toBe("Other: extra spaces");
  });

  it("passes through all context fields unchanged", () => {
    const payload = buildFeedbackPayload({
      ...baseParams,
      reason: "wrong_answer",
      freeText: "",
    });
    expect(payload.verb).toBe(baseParams.verb);
    expect(payload.tense).toBe(baseParams.tense);
    expect(payload.subject).toBe(baseParams.subject);
    expect(payload.correctAnswer).toBe(baseParams.correctAnswer);
    expect(payload.selectedAnswer).toBe(baseParams.selectedAnswer);
    expect(payload.appVersion).toBe(baseParams.appVersion);
    expect(payload.platform).toBe(baseParams.platform);
  });

  it("produces a payload that round-trips through feedbackPayloadSchema", () => {
    const payload = buildFeedbackPayload({
      ...baseParams,
      reason: "confusing",
      freeText: "not sure why this is wrong",
    });
    expect(feedbackPayloadSchema.safeParse(payload).success).toBe(true);
  });
});

const blankQuestion: BlankQuestion = {
  questionType: "fill_in_the_blank",
  verb: "falar",
  tense: "preterite",
  subject: "eu",
  choices: ["falei", "falou", "falámos", "falaram"],
  correctAnswer: "falei",
  sentence: {
    before: "Ontem eu ",
    after: " com a minha avó.",
    translation: "Yesterday I spoke with my grandmother.",
  },
};

describe("blank-question feedback payload (BLANK-03 / D-15 / D-16)", () => {
  const SORTED_KEYS = [
    "appVersion",
    "correctAnswer",
    "message",
    "platform",
    "selectedAnswer",
    "subject",
    "tense",
    "verb",
  ].sort();

  REASONS.forEach((reason) => {
    it(`pins exactly 8 keys and no questionType for reason=${reason}`, () => {
      const payload = buildFeedbackPayload({
        verb: blankQuestion.verb,
        tense: blankQuestion.tense,
        subject: blankQuestion.subject,
        correctAnswer: blankQuestion.correctAnswer,
        selectedAnswer: "falou",
        reason,
        freeText: "",
        appVersion: "1.1.0",
        platform: "ios",
      });
      expect(Object.keys(payload).sort()).toEqual(SORTED_KEYS);
      expect("questionType" in payload).toBe(false);
      expect(payload.message).toBe(reasonLabels[reason]);
      expect(feedbackPayloadSchema.safeParse(payload).success).toBe(true);
    });

    it(`passes fields through and omits sentence text for reason=${reason}`, () => {
      const payload = buildFeedbackPayload({
        verb: blankQuestion.verb,
        tense: blankQuestion.tense,
        subject: blankQuestion.subject,
        correctAnswer: blankQuestion.correctAnswer,
        selectedAnswer: "falou",
        reason,
        freeText: "the sentence sounds odd",
        appVersion: "1.1.0",
        platform: "ios",
      });
      expect(payload.message).toBe(
        `${reasonLabels[reason]}: the sentence sounds odd`,
      );
      expect(payload.message).not.toContain("Ontem eu");
      expect(payload.message).not.toContain(blankQuestion.sentence.translation);
      expect(payload.verb).toBe(blankQuestion.verb);
      expect(payload.tense).toBe(blankQuestion.tense);
      expect(payload.subject).toBe(blankQuestion.subject);
      expect(payload.correctAnswer).toBe(blankQuestion.correctAnswer);
    });
  });

  it("maps a real BlankQuestion to exactly the five contract fields (call-site guard)", () => {
    const props = buildReportModalProps(blankQuestion, "falou");
    expect(Object.keys(props).sort()).toEqual(
      ["correctAnswer", "selectedAnswer", "subject", "tense", "verb"].sort(),
    );
    expect(props.selectedAnswer).toBe("falou");
    expect(JSON.stringify(props)).not.toContain("Ontem eu");
    expect(JSON.stringify(props)).not.toContain("fill_in_the_blank");
    const payload = buildFeedbackPayload({
      ...props,
      reason: "other",
      freeText: "",
      appVersion: "1.1.0",
      platform: "ios",
    });
    expect(Object.keys(payload).sort()).toEqual(SORTED_KEYS);
    expect(feedbackPayloadSchema.safeParse(payload).success).toBe(true);
  });

  it("uses an empty selectedAnswer when nothing is locked", () => {
    expect(buildReportModalProps(blankQuestion, null).selectedAnswer).toBe("");
  });
});
