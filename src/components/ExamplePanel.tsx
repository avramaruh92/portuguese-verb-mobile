import { StyleSheet, Text, View } from "react-native";
import { sentenceParts } from "../quiz/sentenceParts";
import type { SentenceSlot } from "../sentences/types";
import { colors, radius, spacing, typography } from "../theme/tokens";

interface ExamplePanelProps {
  sentence: SentenceSlot | undefined;
  form: string;
}

export function ExamplePanel({ sentence, form }: ExamplePanelProps) {
  // EXMP-07 / D-14: no sentence, no panel, no gap
  if (!sentence) return null;
  const parts = sentenceParts(sentence, form);

  return (
    <View testID="example-panel" style={styles.container}>
      <Text style={styles.caption}>Example</Text>
      <Text
        style={styles.sentence}
        // D-14 / A11Y-05: language tag for VoiceOver voice switching; kept even if the real-device check shows RN 0.86 ignores it (limitation recorded in 43-VERIFICATION)
        accessibilityLanguage="pt-PT"
      >
        {parts.before}
        <Text style={styles.highlight}>{parts.form}</Text>
        {parts.after}
      </Text>
      <Text
        style={styles.translation}
        // D-14 / A11Y-05: language tag for VoiceOver voice switching; kept even if the real-device check shows RN 0.86 ignores it (limitation recorded in 43-VERIFICATION)
        accessibilityLanguage="en"
      >
        {sentence.translation}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.infoSoft,
    borderRadius: radius.control,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
  caption: {
    ...typography.caption,
    color: colors.text,
  },
  sentence: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.sm,
  },
  highlight: {
    fontWeight: typography.bodyStrong.fontWeight,
    textDecorationLine: "underline",
  },
  translation: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.sm,
  },
});
