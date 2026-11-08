// Store + real src/dataset/source.ts integration; only remote.ts is mocked.
// Mutation guards:
// - step 2/4 go red if refreshInBackground stops carrying `sentences`
//   (SENT-02/SENT-03).
// - step 1/3/4 go red if questions stop embedding their own sentence, or a
//   mid-quiz refresh changes an in-progress question's sentence (SENT-03).
// - step 3 goes red if the store ever reads content from the source cache
//   instead of its startQuiz snapshot (FETCH-04/SENT-03).
import { verbs as localVerbs } from "../src/dataset/verbs";
import type { Verb } from "../src/dataset/types";
import type { GenerateOptions } from "../src/quiz/types";
import type { Sentences } from "../src/sentences/types";

jest.mock("../src/dataset/remote");

const options: GenerateOptions = {
  tenses: ["present_indicative", "preterite", "imperfect", "future"],
  verbMode: "regular_only",
};

const remoteSentences: Sentences = {
  version: 1,
  verbs: {
    beber: {
      present_indicative: {
        eu: { before: "Eu ", after: " água.", translation: "I drink water." },
      },
    },
  },
};

const remoteVerbs: Verb[] = localVerbs.filter((v) => !v.isIrregular).slice(0, 5).map((v) => ({ ...v }));
if (!remoteVerbs.some((v) => v.verb === "beber")) {
  remoteVerbs.push({ ...localVerbs.find((v) => v.verb === "beber")! });
}

describe("useQuizStore snapshot vs real background refresh", () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("a background refresh landing mid-quiz does not change the in-progress snapshot; the next startQuiz picks it up", async () => {
    const { fetchRemoteVerbs } = require("../src/dataset/remote") as typeof import("../src/dataset/remote");
    const { resolveVerbs } = require("../src/dataset/source") as typeof import("../src/dataset/source");
    const { useQuizStore } = require("../src/store/useQuizStore") as typeof import("../src/store/useQuizStore");
    const mockedFetch = fetchRemoteVerbs as jest.MockedFunction<typeof fetchRemoteVerbs>;

    // 1. Cold boot falls back to local.
    mockedFetch.mockRejectedValueOnce(new Error("cold boot"));
    await useQuizStore.getState().startQuiz(options);
    const first = useQuizStore.getState();
    expect(first.source).toBe("local");
    expect(first.sentences).toBeUndefined();
    expect(first.status).toBe("in-progress");
    const session = first.session!;
    const questions = session.questions;
    const verbs = first.verbs;
    expect(questions.every((q) => q.questionType === "standard" && q.sentence === undefined)).toBe(true);

    // 2. A real refresh lands while the session is in progress.
    mockedFetch.mockResolvedValueOnce({ verbs: remoteVerbs, learning: undefined, sentences: remoteSentences });
    await resolveVerbs();
    await new Promise((r) => setImmediate(r));
    const after = await resolveVerbs();
    expect(after.source).toBe("remote");
    expect(after.sentences).toBe(remoteSentences);
    expect(mockedFetch).toHaveBeenCalledTimes(2);

    // 3. The in-progress session is untouched.
    useQuizStore.getState().selectAnswer(questions[0]!.choices[0]!);
    useQuizStore.getState().advance();
    const mid = useQuizStore.getState();
    expect(mid.currentIndex).toBe(1);
    expect(mid.sentences).toBeUndefined();
    expect(mid.source).toBe("local");
    expect(mid.verbs).toBe(verbs);
    expect(mid.session).toBe(session);
    expect(mid.session!.questions).toBe(questions);
    expect(mid.session!.questions.every((q) => q.sentence === undefined)).toBe(true);

    // 4. A fresh startQuiz snapshots the refreshed content.
    await useQuizStore.getState().startQuiz(options);
    const next = useQuizStore.getState();
    expect(next.source).toBe("remote");
    expect(next.sentences).toBe(remoteSentences);
    const names = remoteVerbs.map((v) => v.verb);
    expect(next.session!.questions.every((q) => names.includes(q.verb))).toBe(true);
    const blanks = next.session!.questions.filter((q) => q.questionType === "fill_in_the_blank");
    expect(blanks).toHaveLength(1);
    expect(blanks[0]!.verb).toBe("beber");
    expect(blanks[0]!.tense).toBe("present_indicative");
    expect(blanks[0]!.subject).toBe("eu");
    expect(blanks[0]!.sentence).toBe(remoteSentences.verbs.beber!.present_indicative!.eu);
  });
});
