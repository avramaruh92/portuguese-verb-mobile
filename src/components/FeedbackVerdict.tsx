import { StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "../theme/tokens";

interface FeedbackVerdictProps {
  correct: boolean;
  correctAnswer: string;
}

export function FeedbackVerdict({ correct, correctAnswer }: FeedbackVerdictProps) {
  return (
    <View testID="feedback-verdict" style={styles.container}>
      <Text
        accessibilityRole="header"
        style={[
          styles.heading,
          { color: correct ? colors.success : colors.error },
        ]}
      >
        {correct ? "Correct!" : "Incorrect"}
      </Text>
      {correct ? null : (
        <Text style={styles.answer}>
          The answer is <Text style={styles.answerForm}>{correctAnswer}</Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
  },
  heading: {
    ...typography.heading,
    // IN-01: colors.error on background is 4.20:1, so the 20px heading is bold
    // (700) to qualify for WCAG's large-text 3:1 threshold. Token colors unchanged.
    fontWeight: "700",
  },
  answer: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.sm,
  },
  answerForm: {
    ...typography.bodyStrong,
  },
});
