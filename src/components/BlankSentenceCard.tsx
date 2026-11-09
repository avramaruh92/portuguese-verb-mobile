import { StyleSheet, Text, View } from "react-native";
import { sentenceParts } from "../quiz/sentenceParts";
import { composeSentence } from "../sentences/lookup";
import { BLANK_RUN, buildBlankLabel } from "../quiz/blankLabels";
import type { SentenceSlot } from "../sentences/types";
import { colors, radius, spacing, typography } from "../theme/tokens";

interface BlankSentenceCardProps {
  sentence: SentenceSlot;
  form: string;
  answered: boolean;
}

export function BlankSentenceCard({ sentence, form, answered }: BlankSentenceCardProps) {
  const parts = sentenceParts(sentence, form);

  // D-06 / D-10: the unanswered card is one accessible element whose label never
  // contains the form or the translation, so the answer cannot leak to VoiceOver
  // before the learner answers. The translation is not mounted at all (EXMP-06).
  if (!answered) {
    return (
      <View
        testID="blank-sentence-card"
        style={styles.card}
        accessible
        accessibilityRole="text"
        accessibilityLabel={buildBlankLabel(sentence)}
        // D-14 / A11Y-05: language tag for VoiceOver voice switching; kept even if the real-device check shows RN 0.86 ignores it (limitation recorded in 43-VERIFICATION)
        accessibilityLanguage="pt-PT"
      >
        <Text style={styles.sentence}>
          {parts.before}
          <Text style={styles.blank}>{BLANK_RUN}</Text>
          {parts.after}
        </Text>
      </View>
    );
  }

  // D-02 / D-05 / D-11: after answering, the blank is replaced in place by the
  // correct form (bold + underline, even on a wrong pick) and the translation
  // becomes a separate en-tagged sibling element.
  return (
    <View testID="blank-sentence-card" style={styles.card}>
      <Text
        style={styles.sentence}
        accessible
        accessibilityLabel={composeSentence(sentence, form)}
        // D-14 / A11Y-05: language tag for VoiceOver voice switching; kept even if the real-device check shows RN 0.86 ignores it (limitation recorded in 43-VERIFICATION)
        accessibilityLanguage="pt-PT"
      >
        {parts.before}
        <Text style={styles.highlight}>{parts.form}</Text>
        {parts.after}
      </Text>
      <Text
        style={styles.translation}
        accessible
        // D-14 / A11Y-05: language tag for VoiceOver voice switching; kept even if the real-device check shows RN 0.86 ignores it (limitation recorded in 43-VERIFICATION)
        accessibilityLanguage="en"
      >
        {sentence.translation}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.infoSoft,
    borderRadius: radius.control,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  sentence: {
    ...typography.body,
    color: colors.text,
  },
  blank: {
    ...typography.body,
    color: colors.info,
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
