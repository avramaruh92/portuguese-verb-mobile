import { BLANK_RUN, buildBlankLabel, buildHintLine } from "../src/quiz/blankLabels";

const falarSlot = {
  before: "Eu ",
  after: " português.",
  translation: "I speak Portuguese.",
};

describe("BLANK_RUN", () => {
  it("is exactly six underscores", () => {
    expect(BLANK_RUN).toBe("______");
  });

  it("has length 6", () => {
    expect(BLANK_RUN).toHaveLength(6);
  });
});

describe("buildBlankLabel", () => {
  it("builds 'Eu, blank, português.' from a mid-sentence slot", () => {
    expect(buildBlankLabel(falarSlot)).toBe("Eu, blank, português.");
  });

  it("handles an empty before (blank at sentence start)", () => {
    expect(
      buildBlankLabel({
        before: "",
        after: " fala português.",
        translation: "He speaks Portuguese.",
      }),
    ).toBe("blank, fala português.");
  });

  it("handles an empty after (blank at sentence end)", () => {
    expect(
      buildBlankLabel({
        before: "Ontem eu ",
        after: ".",
        translation: "Yesterday I spoke.",
      }),
    ).toBe("Ontem eu, blank.");
  });

  it("handles both sides empty", () => {
    expect(buildBlankLabel({ before: "", after: "", translation: "" })).toBe(
      "blank",
    );
  });

  it("does not double a trailing comma in before", () => {
    expect(
      buildBlankLabel({
        before: "Ele disse, ",
        after: " ontem.",
        translation: "He said yesterday.",
      }),
    ).toBe("Ele disse, blank, ontem.");
  });

  it("does not leave a trailing colon or semicolon before the blank (IN-02)", () => {
    expect(
      buildBlankLabel({
        before: "Ele disse: ",
        after: " ontem.",
        translation: "He said yesterday.",
      }),
    ).toBe("Ele disse, blank, ontem.");
  });

  it("appends closing punctuation directly (IN-02)", () => {
    expect(
      buildBlankLabel({
        before: "(Eu ",
        after: ") disse",
        translation: "(I) said",
      }),
    ).toBe("(Eu, blank) disse");
  });

  it("keeps accents byte-for-byte", () => {
    const label = buildBlankLabel({
      before: "Nós ",
      after: " no Porto à noite.",
      translation: "We ... at night in Porto.",
    });
    expect(label).toContain("Nós");
    expect(label).toContain("à noite.");
  });

  it("never contains underscores or the correct form", () => {
    const fixtures = [
      { sentence: falarSlot, form: "falo" },
      {
        sentence: { before: "Ontem eu ", after: ".", translation: "" },
        form: "falei",
      },
      {
        sentence: { before: "Nós ", after: " no Porto à noite.", translation: "" },
        form: "falámos",
      },
    ];
    for (const { sentence, form } of fixtures) {
      const label = buildBlankLabel(sentence);
      expect(label).toContain("blank");
      expect(label).not.toContain("_");
      expect(label).not.toContain(form);
    }
  });
});

describe("buildHintLine", () => {
  it("includes the grammar name for preterite", () => {
    expect(
      buildHintLine({
        infinitive: "falar",
        translation: "to speak",
        tense: "preterite",
        subject: "eu",
      }),
    ).toBe("falar (to speak) · Completed past (Pretérito perfeito) · eu");
  });

  it("includes the grammar name for imperfect and the nós label", () => {
    expect(
      buildHintLine({
        infinitive: "falar",
        translation: "to speak",
        tense: "imperfect",
        subject: "nos",
      }),
    ).toBe("falar (to speak) · Imperfect past (Pretérito imperfeito) · nós");
  });

  it("omits the grammar name for present_indicative", () => {
    expect(
      buildHintLine({
        infinitive: "falar",
        translation: "to speak",
        tense: "present_indicative",
        subject: "eu",
      }),
    ).toBe("falar (to speak) · Present · eu");
  });

  it("omits the grammar name for future and uses eles/elas", () => {
    expect(
      buildHintLine({
        infinitive: "falar",
        translation: "to speak",
        tense: "future",
        subject: "eles_elas",
      }),
    ).toBe("falar (to speak) · Future · eles/elas");
  });

  it("omits the parentheses when translation is empty", () => {
    expect(
      buildHintLine({
        infinitive: "falar",
        translation: "",
        tense: "present_indicative",
        subject: "eu",
      }),
    ).toBe("falar · Present · eu");
  });
});
