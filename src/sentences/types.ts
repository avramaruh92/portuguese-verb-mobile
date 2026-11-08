import type { z } from "zod";
import type { Subject, Tense } from "../dataset/types";
import type { SentenceSlotSchema } from "./schema";

export type SentenceSlot = z.infer<typeof SentenceSlotSchema>;

export interface Sentences {
  version: 1;
  verbs: Record<string, Partial<Record<Tense, Partial<Record<Subject, SentenceSlot>>>>>;
}
