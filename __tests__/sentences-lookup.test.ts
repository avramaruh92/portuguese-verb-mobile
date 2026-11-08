import { composeSentence, getSentence } from "../src/sentences/lookup";
import type { Subject, Tense } from "../src/dataset/types";
import { parseSentences } from "../src/sentences/schema";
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

describe("getSentence inherited keys at tense and subject level", () => {
  it("does not resolve an inherited subject key", () => {
    expect(
      getSentence(sentences, "falar", "present_indicative", "constructor" as unknown as Subject),
    ).toBeUndefined();
  });
  it("does not resolve inherited tense and subject keys", () => {
    expect(
      getSentence(sentences, "falar", "toString" as unknown as Tense, "name" as unknown as Subject),
    ).toBeUndefined();
  });
  it("returns the slot for a parsed block keyed toString", () => {
    const raw = JSON.parse(
      `{"version":1,"verbs":{"toString":{"future":{"tu":${JSON.stringify(slot)}}}}}`,
    );
    const parsed = parseSentences(raw);
    expect(getSentence(parsed, "toString", "future", "tu")).toEqual(slot);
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
