import type { Verb } from "../src/dataset/types";
import { verbs as localVerbs } from "../src/dataset/verbs";
import type { Sentences } from "../src/sentences/types";

const sampleSentences: Sentences = {
  version: 1,
  verbs: {
    beber: {
      present_indicative: {
        eu: { before: "Eu", after: "água.", translation: "I drink water." },
      },
    },
  },
};

jest.mock("../src/dataset/remote");

const sampleRemoteVerb: Verb = {
  verb: "beber",
  translation: "to drink",
  isIrregular: false,
  conjugations: {
    present_indicative: {
      eu: "bebo",
      tu: "bebes",
      ele_ela: "bebe",
      nos: "bebemos",
      voces: "bebem",
      eles_elas: "bebem",
    },
    preterite: {
      eu: "bebi",
      tu: "bebeste",
      ele_ela: "bebeu",
      nos: "bebemos",
      voces: "beberam",
      eles_elas: "beberam",
    },
    imperfect: {
      eu: "bebia",
      tu: "bebias",
      ele_ela: "bebia",
      nos: "bebíamos",
      voces: "bebiam",
      eles_elas: "bebiam",
    },
    future: {
      eu: "beberei",
      tu: "beberás",
      ele_ela: "beberá",
      nos: "beberemos",
      voces: "beberão",
      eles_elas: "beberão",
    },
  },
};

describe("resolveVerbs / prefetch", () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("resolves { verbs: <remote>, source: 'remote' } when fetchRemoteVerbs resolves", async () => {
    const { fetchRemoteVerbs } = require("../src/dataset/remote");
    fetchRemoteVerbs.mockResolvedValue({ verbs: [sampleRemoteVerb], learning: undefined, sentences: undefined });

    const { resolveVerbs } = require("../src/dataset/source");

    const result = await resolveVerbs();

    expect(result).toEqual({ verbs: [sampleRemoteVerb], source: "remote", learning: undefined });
  });

  it("resolves { verbs: localVerbs, source: 'local' } when fetchRemoteVerbs rejects", async () => {
    const { fetchRemoteVerbs } = require("../src/dataset/remote");
    fetchRemoteVerbs.mockRejectedValue(new Error("network error"));

    const { resolveVerbs } = require("../src/dataset/source");

    const result = await resolveVerbs();

    expect(result).toEqual({ verbs: localVerbs, source: "local", learning: undefined });
  });

  it("never rejects regardless of the fetchRemoteVerbs failure mode", async () => {
    const { fetchRemoteVerbs } = require("../src/dataset/remote");
    fetchRemoteVerbs.mockRejectedValue(new Error("timeout"));

    const { resolveVerbs } = require("../src/dataset/source");

    await expect(resolveVerbs()).resolves.not.toThrow();
  });

  it("invokes fetchRemoteVerbs at most once across multiple resolveVerbs() calls", async () => {
    const { fetchRemoteVerbs } = require("../src/dataset/remote");
    fetchRemoteVerbs.mockResolvedValue({ verbs: [sampleRemoteVerb], learning: undefined, sentences: undefined });

    const { resolveVerbs } = require("../src/dataset/source");

    await resolveVerbs();
    await resolveVerbs();
    await resolveVerbs();

    expect(fetchRemoteVerbs).toHaveBeenCalledTimes(1);
  });

  describe("local-fallback retry (WR-01)", () => {
    const flush = () => new Promise((r) => setTimeout(r, 0));

    it("returns the cached local result immediately and retries remote in the background on the next call", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs
        .mockRejectedValueOnce(new Error("cold boot timeout"))
        .mockResolvedValueOnce({ verbs: [sampleRemoteVerb], learning: undefined, sentences: undefined });

      const { resolveVerbs } = require("../src/dataset/source");

      expect((await resolveVerbs()).source).toBe("local");

      // Second call does not block on the retry: still the local snapshot.
      expect(await resolveVerbs()).toEqual({ verbs: localVerbs, source: "local", learning: undefined });
      expect(fetchRemoteVerbs).toHaveBeenCalledTimes(2);

      await flush();

      // Once the background retry succeeds, later calls get remote content.
      expect(await resolveVerbs()).toEqual({ verbs: [sampleRemoteVerb], source: "remote", learning: undefined });
      await resolveVerbs();
      expect(fetchRemoteVerbs).toHaveBeenCalledTimes(2);
    });

    it("runs at most one background retry at a time", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs.mockRejectedValueOnce(new Error("offline"));
      fetchRemoteVerbs.mockImplementationOnce(() => new Promise(() => {}));

      const { resolveVerbs } = require("../src/dataset/source");

      await resolveVerbs();
      await resolveVerbs();
      await resolveVerbs();
      await resolveVerbs();

      expect(fetchRemoteVerbs).toHaveBeenCalledTimes(2);
    });

    it("stays on local when the retry fails and retries again on a later call", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs.mockRejectedValue(new Error("offline"));

      const { resolveVerbs } = require("../src/dataset/source");

      await resolveVerbs();
      await resolveVerbs();
      await flush();
      expect((await resolveVerbs()).source).toBe("local");
      await flush();

      expect(fetchRemoteVerbs).toHaveBeenCalledTimes(3);
    });

    it("never re-fetches once a remote result is cached", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs.mockResolvedValue({ verbs: [sampleRemoteVerb], learning: undefined, sentences: undefined });

      const { resolveVerbs } = require("../src/dataset/source");

      await resolveVerbs();
      await flush();
      await resolveVerbs();
      await flush();

      expect(fetchRemoteVerbs).toHaveBeenCalledTimes(1);
    });
  });

  it("prefetch() triggers resolution once without requiring the caller to await it", async () => {
    const { fetchRemoteVerbs } = require("../src/dataset/remote");
    fetchRemoteVerbs.mockResolvedValue({ verbs: [sampleRemoteVerb], learning: undefined, sentences: undefined });

    const { prefetch, resolveVerbs } = require("../src/dataset/source");

    prefetch();
    const result = await resolveVerbs();

    expect(fetchRemoteVerbs).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ verbs: [sampleRemoteVerb], source: "remote", learning: undefined });
  });

  it("flows a non-undefined learning value through resolveVerbs() when fetchRemoteVerbs resolves one", async () => {
    const sampleLearning = {
      version: 1 as const,
      templates: {
        wrongTense: "wrong tense",
        wrongSubject: "wrong subject",
        wrongTenseAndSubject: "wrong tense and subject",
        correctAnswerReveal: "correct answer reveal",
        generic: "generic",
      },
      verbs: {
        beber: { irregularTenses: [] },
      },
    };
    const { fetchRemoteVerbs } = require("../src/dataset/remote");
    fetchRemoteVerbs.mockResolvedValue({ verbs: [sampleRemoteVerb], learning: sampleLearning });

    const { resolveVerbs } = require("../src/dataset/source");

    const result = await resolveVerbs();

    expect(result).toEqual({ verbs: [sampleRemoteVerb], source: "remote", learning: sampleLearning });
  });

  describe("sentences (SENT-02)", () => {
    const flush = () => new Promise((r) => setTimeout(r, 0));

    it("carries sentences on the remote path", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs.mockResolvedValue({
        verbs: [sampleRemoteVerb],
        learning: undefined,
        sentences: sampleSentences,
      });
      const { resolveVerbs } = require("../src/dataset/source");
      const result = await resolveVerbs();
      expect(result.source).toBe("remote");
      expect(result.sentences).toBe(sampleSentences);
    });

    it("has no sentences on the local fallback (D-11)", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs.mockRejectedValue(new Error("offline"));
      const { resolveVerbs } = require("../src/dataset/source");
      const result = await resolveVerbs();
      expect(result.source).toBe("local");
      expect(result.sentences).toBeUndefined();
    });

    it("carries sentences after a background refresh retry", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs
        .mockRejectedValueOnce(new Error("cold boot timeout"))
        .mockResolvedValueOnce({
          verbs: [sampleRemoteVerb],
          learning: undefined,
          sentences: sampleSentences,
        });
      const { resolveVerbs } = require("../src/dataset/source");
      const first = await resolveVerbs();
      expect(first.source).toBe("local");
      expect(first.sentences).toBeUndefined();
      await resolveVerbs();
      await flush();
      const next = await resolveVerbs();
      expect(next.source).toBe("remote");
      expect(next.sentences).toBe(sampleSentences);
    });

    it("keeps sentences undefined for a pre-sentences backend", async () => {
      const { fetchRemoteVerbs } = require("../src/dataset/remote");
      fetchRemoteVerbs.mockResolvedValue({
        verbs: [sampleRemoteVerb],
        learning: undefined,
        sentences: undefined,
      });
      const { resolveVerbs } = require("../src/dataset/source");
      const result = await resolveVerbs();
      expect(result.source).toBe("remote");
      expect(result.sentences).toBeUndefined();
    });
  });
});
