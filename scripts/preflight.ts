import { readFileSync } from "node:fs";
import path from "node:path";

const BASE_URL = "https://portuguese-verb-api-fra.onrender.com";
const HEALTH_ENDPOINT = `${BASE_URL}/health`;
const CONTENT_ENDPOINT = `${BASE_URL}/content/verbs`;
const FEEDBACK_ENDPOINT = `${BASE_URL}/feedback`;
const PRODUCT_FEEDBACK_ENDPOINT = `${BASE_URL}/product-feedback`;
// Overall abort for the dev tool. /health runs first with only this limit so
// it absorbs a Render cold boot; the later checks must also finish within the
// app's own timeouts, or a PASS would not prove the app gets that response.
const TIMEOUT_MS = 90_000;
const CONTENT_BUDGET_MS = 15_000; // src/dataset/remote.ts TIMEOUT_MS (NET-01)
const FEEDBACK_BUDGET_MS = 45_000; // src/feedback + src/productFeedback TIMEOUT_MS (NET-02)
// npm run preflight always runs from the repo root, so the working directory locates the
// fixture. __dirname / import.meta.url are not used because module-type detection
// under Node type stripping is not relied on.
const SENTENCES_FIXTURE_PATH = path.resolve(
  process.cwd(),
  "__tests__/fixtures/content-verbs-v1.2.sample.json",
);

const DUMMY_FEEDBACK_PAYLOAD = {
  message: "preflight smoke test — ignore",
  verb: "falar",
  tense: "present_indicative",
  subject: "eu",
  correctAnswer: "falo",
  selectedAnswer: "falo",
  appVersion: "preflight",
  platform: "ios",
};

const DUMMY_PRODUCT_FEEDBACK_PAYLOAD = {
  category: "other",
  message: "preflight smoke test — ignore",
  screen: "setup",
  appVersion: "preflight",
  platform: "ios",
};

interface CheckResult {
  label: string;
  ok: boolean;
  actual: number | string;
  expected: string;
}

async function checkStatus(
  label: string,
  url: string,
  expectedStatus: number,
  budgetMs: number,
  init?: RequestInit,
): Promise<CheckResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const expected = `${expectedStatus} within ${budgetMs}ms`;
  const started = Date.now();

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const ms = Date.now() - started;
    return {
      label,
      ok: response.status === expectedStatus && ms <= budgetMs,
      actual: `${response.status} in ${ms}ms`,
      expected,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const ms = Date.now() - started;
    return { label, ok: false, actual: `error after ${ms}ms: ${message}`, expected };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function checkHealth(): Promise<CheckResult> {
  return checkStatus("/health", HEALTH_ENDPOINT, 200, TIMEOUT_MS);
}

async function checkContentVerbs(): Promise<CheckResult> {
  return checkStatus("/content/verbs", CONTENT_ENDPOINT, 200, CONTENT_BUDGET_MS);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Counts sentence verbs and leaf slots (verb -> tense -> subject). Zeros when absent.
function countSentences(payload: unknown): { verbs: number; slots: number } {
  if (!isRecord(payload) || !isRecord(payload.sentences)) return { verbs: 0, slots: 0 };
  const verbsNode = payload.sentences.verbs;
  if (!isRecord(verbsNode)) return { verbs: 0, slots: 0 };
  let verbs = 0;
  let slots = 0;
  for (const tenses of Object.values(verbsNode)) {
    verbs += 1;
    if (!isRecord(tenses)) continue;
    for (const subjects of Object.values(tenses)) {
      if (!isRecord(subjects)) continue;
      for (const leaf of Object.values(subjects)) {
        if (isRecord(leaf)) slots += 1;
      }
    }
  }
  return { verbs, slots };
}

// Order-sensitive semantic parity of live /content/verbs vs the pinned v1.2 fixture (D-05).
// Never compares raw bytes: live is compact, the fixture is pretty-printed.
async function checkSentencesParity(): Promise<CheckResult> {
  const label = "/content/verbs fixture parity";
  const expected = "live deep-equals v1.2 fixture (key and verbs[] order)";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = Date.now();

  try {
    const response = await fetch(CONTENT_ENDPOINT, { signal: controller.signal });
    if (response.status !== 200) {
      return { label, ok: false, actual: `status ${response.status}`, expected };
    }
    const liveText = await response.text();
    const ms = Date.now() - started;
    const fixtureText = readFileSync(SENTENCES_FIXTURE_PATH, "utf-8");
    const live: unknown = JSON.parse(liveText);
    const fixture: unknown = JSON.parse(fixtureText);
    const liveCounts = countSentences(live);
    const fixtureCounts = countSentences(fixture);

    if (JSON.stringify(live) === JSON.stringify(fixture)) {
      return {
        label,
        ok: true,
        actual: `${fixtureCounts.verbs} sentence verbs / ${fixtureCounts.slots} slots match fixture; ${Buffer.byteLength(liveText)} B decoded in ${ms}ms`,
        expected,
      };
    }

    let reason = "deep-equal failed";
    if (liveCounts.verbs !== fixtureCounts.verbs || liveCounts.slots !== fixtureCounts.slots) {
      reason = `sentence counts differ (live ${liveCounts.verbs}/${liveCounts.slots} vs fixture ${fixtureCounts.verbs}/${fixtureCounts.slots} verbs/slots)`;
    } else if (
      isRecord(live) &&
      isRecord(fixture) &&
      JSON.stringify(Object.keys(live)) !== JSON.stringify(Object.keys(fixture))
    ) {
      reason = "top-level keys differ";
    }
    const differing: string[] = [];
    if (isRecord(live) && isRecord(fixture)) {
      for (const section of ["verbs", "learning", "sentences"]) {
        if (JSON.stringify(live[section]) !== JSON.stringify(fixture[section])) {
          differing.push(section);
        }
      }
      const lv = live.verbs;
      const fv = fixture.verbs;
      if (Array.isArray(lv) && Array.isArray(fv) && lv.length === fv.length) {
        const i = lv.findIndex((v, idx) => JSON.stringify(v) !== JSON.stringify(fv[idx]));
        if (i >= 0) {
          const name = isRecord(lv[i]) && typeof lv[i].verb === "string" ? ` (${lv[i].verb})` : "";
          reason += `; first differing verbs[${i}]${name}`;
        }
      }
    }
    return {
      label,
      ok: false,
      actual: `${reason}; differs: ${differing.join(", ") || "unknown"} — inspect the diff; re-copy the fixture and update the pin only if the backend change is intended`,
      expected,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const ms = Date.now() - started;
    return { label, ok: false, actual: `error after ${ms}ms: ${message}`, expected };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function checkFeedback(): Promise<CheckResult> {
  return checkStatus("/feedback", FEEDBACK_ENDPOINT, 201, FEEDBACK_BUDGET_MS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(DUMMY_FEEDBACK_PAYLOAD),
  });
}

async function checkProductFeedback(): Promise<CheckResult> {
  return checkStatus("/product-feedback", PRODUCT_FEEDBACK_ENDPOINT, 201, FEEDBACK_BUDGET_MS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(DUMMY_PRODUCT_FEEDBACK_PAYLOAD),
  });
}

async function main(): Promise<void> {
  const results = [
    await checkHealth(),
    await checkContentVerbs(),
    await checkSentencesParity(),
    await checkFeedback(),
    await checkProductFeedback(),
  ];

  for (const result of results) {
    if (result.ok) {
      console.log(`PASS ${result.label} -> ${result.actual}`);
    } else {
      console.log(`FAIL ${result.label} -> expected ${result.expected} got ${result.actual}`);
    }
  }

  const failed = results.filter((r) => !r.ok);
  const passedCount = results.length - failed.length;
  console.log(`${passedCount}/${results.length} checks passed`);

  if (failed.length > 0) {
    process.exit(1);
  }
}

main();
