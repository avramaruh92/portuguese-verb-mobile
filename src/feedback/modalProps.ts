import type { Question } from "../quiz/types";
import type { ReportFeedbackModalProps } from "./ReportFeedbackModal";

export type ReportModalQuestionProps = Pick<
  ReportFeedbackModalProps,
  "verb" | "tense" | "subject" | "correctAnswer" | "selectedAnswer"
>;

// D-15 / D-16: the report modal receives only the five contract fields from a
// question. questionType and sentence text are deliberately never forwarded, so
// blank questions report exactly like standard ones. Pure so it can be unit-tested.
export function buildReportModalProps(
  question: Question,
  lockedChoice: string | null,
): ReportModalQuestionProps {
  return {
    verb: question.verb,
    tense: question.tense,
    subject: question.subject,
    correctAnswer: question.correctAnswer,
    selectedAnswer: lockedChoice ?? "",
  };
}
