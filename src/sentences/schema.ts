import { z } from "zod";
import { SUBJECTS, TENSES } from "../dataset/types";
import type { Sentences } from "./types";

// Unlike LearningContentSchema (a small closed block parsed all-or-nothing, since
// one bad field makes templates unusable), sentences are many independent slots
// and the contract says a missing slot is only ineligible. One corrupt slot must
// not discard the rest, and the parser must never throw or fail the verb dataset
// or learning (SENT-01).

// Empty before/after is legitimate: a sentence can start or end with the
// conjugated word (A2). z.object strips unknown leaf fields (A5).
export const SentenceSlotSchema = z.object({
  before: z.string(),
  after: z.string(),
  translation: z.string().min(1),
});

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

// Fail open per slot: Hermes `normalize` support is unverified (A1). The check
// only drops slots; it never rewrites data.
function isNfc(s: string): boolean {
  try {
    if (typeof s.normalize !== "function") return true;
    return s === s.normalize("NFC");
  } catch {
    return true;
  }
}

// Prototype-pollution guard for verb keys (T-40-01)
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function parseSentences(raw: unknown): Sentences | undefined {
  try {
    if (!isPlainObject(raw) || raw.version !== 1 || !isPlainObject(raw.verbs)) {
      return undefined;
    }
    const out: Sentences["verbs"] = {};
    for (const [verb, tenses] of Object.entries(raw.verbs)) {
      if (UNSAFE_KEYS.has(verb) || !isPlainObject(tenses)) continue;
      // Only known TENSES x SUBJECTS are read: bounds work and hides unknown keys (T-40-02)
      for (const tense of TENSES) {
        const bySubject = tenses[tense];
        if (!isPlainObject(bySubject)) continue;
        for (const subject of SUBJECTS) {
          const result = SentenceSlotSchema.safeParse(bySubject[subject]);
          if (!result.success) continue;
          const { before, after, translation } = result.data;
          if (!isNfc(before) || !isNfc(after) || !isNfc(translation)) continue;
          ((out[verb] ??= {})[tense] ??= {})[subject] = result.data;
        }
      }
    }
    return Object.keys(out).length > 0 ? { version: 1, verbs: out } : undefined;
  } catch {
    return undefined;
  }
}
