import { API_BASE_URL } from "../config/api";
import type { Verb } from "./types";
import { validateDataset } from "./validate";
import { LearningContentSchema } from "../learning/schema";
import type { LearningContent } from "../learning/types";
import { parseSentences } from "../sentences/schema";
import type { Sentences } from "../sentences/types";

const CONTENT_ENDPOINT = `${API_BASE_URL}/content/verbs`;
const TIMEOUT_MS = 15_000;

export async function fetchRemoteVerbs(): Promise<{
  verbs: Verb[];
  learning: LearningContent | undefined;
  sentences: Sentences | undefined;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(CONTENT_ENDPOINT, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`content fetch failed: ${response.status}`);
    }

    const payload = await response.json();

    if (!Array.isArray(payload.verbs)) {
      throw new Error("content fetch failed: payload.verbs is not an array");
    }

    const { valid, errors } = validateDataset(payload.verbs);
    if (!valid) {
      throw new Error(`invalid remote dataset shape: ${errors.join("; ")}`);
    }

    const learningResult = LearningContentSchema.safeParse(payload.learning);
    const learning = learningResult.success ? learningResult.data : undefined;

    // Optional sub-payload parsed per slot and never throws, so a sentences
    // defect can never fail the dataset or learning (SENT-01).
    const sentences = parseSentences(payload.sentences);

    return { verbs: payload.verbs as Verb[], learning, sentences };
  } finally {
    clearTimeout(timeoutId);
  }
}
