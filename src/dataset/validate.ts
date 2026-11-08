import { z } from "zod";

import { FormMatchSchema } from "../learning/schema";

const SubjectConjugationsSchema = z.object({
  eu: z.string().min(1),
  tu: z.string().min(1),
  ele_ela: z.string().min(1),
  nos: z.string().min(1),
  voces: z.string().min(1),
  eles_elas: z.string().min(1),
});

const TenseConjugationsSchema = z.object({
  present_indicative: SubjectConjugationsSchema,
  preterite: SubjectConjugationsSchema,
  imperfect: SubjectConjugationsSchema,
  future: SubjectConjugationsSchema,
});

export const VerbSchema = z.object({
  verb: z.string().min(1),
  translation: z.string().min(1),
  isIrregular: z.boolean(),
  conjugations: TenseConjugationsSchema,
  formIndex: z.record(z.string(), z.array(FormMatchSchema)).optional(),
});

export function validateDataset(verbs: unknown[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  // Phase 41 WR-01: verb names must be unique. The quiz engine keys triples by
  // verb name, so a repeated name yields duplicate triples (short mix sessions)
  // and first-vs-last lookup disagreement. Rejecting here makes a duplicated
  // remote payload fall back to local like any other invalid payload, and
  // leaves the engine's legacy path untouched.
  const firstIndexByName = new Map<string, number>();

  verbs.forEach((v, i) => {
    const result = VerbSchema.safeParse(v);
    if (!result.success) {
      const issues = result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      errors.push(`verbs[${i}]: ${issues}`);
      return;
    }
    const name = result.data.verb;
    const firstIndex = firstIndexByName.get(name);
    if (firstIndex !== undefined) {
      errors.push(`verbs[${i}]: verb: duplicate verb name "${name}" (first at verbs[${firstIndex}])`);
    } else {
      firstIndexByName.set(name, i);
    }
  });

  return { valid: errors.length === 0, errors };
}
