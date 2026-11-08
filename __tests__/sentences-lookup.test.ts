import { composeSentence, getSentence } from "../src/sentences/lookup";
import type { Sentences } from "../src/sentences/types";

const slot = { before: "Eu ", after: " português.", translation: "I speak Portuguese." };
const sentences: Sentences = { version: 1, verbs: { falar: { present_indicative: { eu: slot } } } };

describe("getSentence", () => {
  it("returns undefined when sentences is undefined", () => {
    expect(getSentence(undefined, "falar", "present_indicative", "eu")).toBeUndefined();
  });
  it("returns the exact slot", () => {
    expect(getSentence(sentences, "falar", "present_indicative", "eu")).toBe(slot);
  });
  it("returns undefined for missing verb, tense, subject", () => {
    expect(getSentence(sentences, "comer", "present_indicative", "eu")).toBeUndefined();
    expect(getSentence(sentences, "falar", "future", "eu")).toBeUndefined();
    expect(getSentence(sentences, "falar", "present_indicative", "tu")).toBeUndefined();
  });
  it.each(["constructor", "toString", "__proto__"])("ignores inherited key %s", (k) => {
    expect(getSentence(sentences, k, "present_indicative", "eu")).toBeUndefined();
  });
});

describe("composeSentence", () => {
  it("joins before + conjugated + after", () => {
    expect(composeSentence(slot, "falo")).toBe("Eu falo português.");
  });
  it("returns the word when before/after empty", () => {
    expect(composeSentence({ before: "", after: "", translation: "t" }, "falo")).toBe("falo");
  });
});
