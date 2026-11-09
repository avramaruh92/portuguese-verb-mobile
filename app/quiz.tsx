import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Constants from "expo-constants";
import { Stack, useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuizStore } from "../src/store/useQuizStore";
import { subjectLabels, tenseLabels, tenseGrammarNames } from "../src/quiz/labels";
import { resolveChoiceStyle } from "../src/quiz/choiceStyle";
import { ReportFeedbackModal } from "../src/feedback/ReportFeedbackModal";
import { ProductFeedbackModal } from "../src/productFeedback/ProductFeedbackModal";
import { colors, spacing, radius, typography } from "../src/theme/tokens";
import { OfflinePill } from "../src/components/OfflinePill";
import { ExplanationPanel } from "../src/components/ExplanationPanel";
import { FeedbackVerdict } from "../src/components/FeedbackVerdict";
import { ExamplePanel } from "../src/components/ExamplePanel";
import { BlankSentenceCard } from "../src/components/BlankSentenceCard";
import { selectExplanation } from "../src/learning/explain";
import { buildAnnouncement } from "../src/quiz/announce";
import { computeRevealScrollY } from "../src/quiz/revealScroll";
import { buildHintLine } from "../src/quiz/blankLabels";

export default function Quiz() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const session = useQuizStore((s) => s.session);
  const currentIndex = useQuizStore((s) => s.currentIndex);
  const lockedChoice = useQuizStore((s) => s.lockedChoice);
  const status = useQuizStore((s) => s.status);
  const verbs = useQuizStore((s) => s.verbs);
  const learning = useQuizStore((s) => s.learning);
  const source = useQuizStore((s) => s.source);
  const selectAnswer = useQuizStore((s) => s.selectAnswer);
  const advance = useQuizStore((s) => s.advance);
  const reset = useQuizStore((s) => s.reset);
  const [reportVisible, setReportVisible] = useState(false);
  const [productFeedbackVisible, setProductFeedbackVisible] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const viewportHRef = useRef(0);
  const pendingRevealRef = useRef(false);
  const reduceMotionRef = useRef(false);

  // D-16: track Reduce Motion so the reveal scroll can skip animation
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) reduceMotionRef.current = enabled;
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      reduceMotionRef.current = enabled;
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  function confirmExit(onConfirm: () => void) {
    Alert.alert("Quit Quiz?", "Your progress will be lost.", [
      { text: "Keep Practicing", style: "cancel" },
      { text: "Quit Quiz", style: "destructive", onPress: onConfirm },
    ]);
  }

  function onConfirm() {
    reset();
    router.replace("/");
  }

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (status !== "in-progress") return;
      e.preventDefault();
      confirmExit(onConfirm);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, status, reset, router]);

  function handleExitPress() {
    if (status !== "in-progress") return;
    confirmExit(onConfirm);
  }

  const appVersion = Constants.expoConfig?.version ?? "unknown";
  const platform: "ios" | "android" = Platform.OS === "android" ? "android" : "ios";

  if (!session) return null;

  const question = session.questions[currentIndex];
  if (!question) return null;

  const currentVerb = verbs.find((v) => v.verb === question.verb);
  const explanation =
    lockedChoice !== null && lockedChoice !== question.correctAnswer && currentVerb
      ? selectExplanation(currentVerb, lockedChoice, question, learning)
      : undefined;
  const total = session.questions.length;
  const progress = (currentIndex + 1) / total;

  function handleSelect(choice: string) {
    // question! is safe: handlers only fire after the early returns above ensured it exists
    if (useQuizStore.getState().lockedChoice !== null) return;
    selectAnswer(choice);
    // queue: true so iOS does not cut this off with the pressed element's state speech
    AccessibilityInfo.announceForAccessibilityWithOptions(
      buildAnnouncement({
        correct: choice === question!.correctAnswer,
        correctAnswer: question!.correctAnswer,
        sentence: question!.sentence,
      }),
      { queue: true },
    );
    pendingRevealRef.current = true;
  }

  function handleRevealLayout(e: LayoutChangeEvent) {
    if (!pendingRevealRef.current) return;
    pendingRevealRef.current = false;
    const y = computeRevealScrollY({
      scrollY: scrollYRef.current,
      viewportH: viewportHRef.current,
      blockY: e.nativeEvent.layout.y,
      blockH: e.nativeEvent.layout.height,
    });
    if (y !== null) {
      scrollRef.current?.scrollTo({ y, animated: !reduceMotionRef.current });
    }
  }

  function handleAdvance() {
    advance();
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    scrollYRef.current = 0;
    const nextStatus = useQuizStore.getState().status;
    if (nextStatus === "completed") {
      router.replace("/results");
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "",
          headerLeft: () => (
            <Pressable onPress={handleExitPress}>
              <Text style={styles.exitButtonText}>Exit</Text>
            </Pressable>
          ),
        }}
      />
      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.content}
          scrollEventThrottle={16}
          onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
            scrollYRef.current = e.nativeEvent.contentOffset.y;
          }}
          onLayout={(e: LayoutChangeEvent) => {
            viewportHRef.current = e.nativeEvent.layout.height;
          }}
        >
          <OfflinePill source={source} />
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              {currentIndex + 1} / {total}
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
          </View>

          <View style={styles.questionBlock}>
            {question.questionType === "fill_in_the_blank" ? (
              <>
                <Text style={styles.verbHeading}>Complete the sentence</Text>
                <BlankSentenceCard
                  sentence={question.sentence}
                  form={question.correctAnswer}
                  answered={lockedChoice !== null}
                />
                <Text style={styles.hintLine}>
                  {buildHintLine({
                    infinitive: question.verb,
                    translation: currentVerb?.translation ?? "",
                    tense: question.tense,
                    subject: question.subject,
                  })}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.verbHeading}>{question.verb}</Text>
                <Text style={styles.metaRow}>
                  {currentVerb?.translation ?? ""} · {tenseLabels[question.tense]}
                  {tenseGrammarNames[question.tense]
                    ? ` (${tenseGrammarNames[question.tense]})`
                    : ""}{" "}
                  · {subjectLabels[question.subject]}
                </Text>
              </>
            )}
          </View>

          <View style={styles.choices}>
            {question.choices.map((choice) => {
              const base = resolveChoiceStyle(choice, question.correctAnswer, lockedChoice, false);
              return (
                <Pressable
                  key={choice}
                  onPress={() => handleSelect(choice)}
                  disabled={lockedChoice !== null}
                  accessibilityRole="button"
                  accessibilityLabel={choice}
                  accessibilityState={{
                    selected: lockedChoice === choice,
                    disabled: lockedChoice !== null,
                  }}
                  style={({ pressed }) => [
                    styles.choice,
                    {
                      backgroundColor: resolveChoiceStyle(
                        choice,
                        question.correctAnswer,
                        lockedChoice,
                        pressed,
                      ).backgroundColor,
                    },
                  ]}
                >
                  <Text style={[styles.choiceText, { color: base.textColor }]}>{choice}</Text>
                </Pressable>
              );
            })}
          </View>

          {lockedChoice !== null && (
            <View onLayout={handleRevealLayout}>
              <FeedbackVerdict
                correct={lockedChoice === question.correctAnswer}
                correctAnswer={question.correctAnswer}
              />
              {/* D-01: the sentence is shown once in the question block, so blank questions omit the ExamplePanel */}
              {question.questionType !== "fill_in_the_blank" && (
                <ExamplePanel sentence={question.sentence} form={question.correctAnswer} />
              )}
              {/* WR-02: inside the measured block so the reveal scroll covers the explanation */}
              {explanation && <ExplanationPanel text={explanation} />}
            </View>
          )}

          <View
            style={[styles.feedbackRow, explanation ? styles.feedbackRowAfterExplanation : null]}
          >
            <Pressable
              onPress={() => setReportVisible(true)}
              // WR-03: gated until an answer is locked; hidden from VoiceOver too, not just visually
              disabled={lockedChoice === null}
              accessibilityElementsHidden={lockedChoice === null}
              importantForAccessibility={lockedChoice === null ? "no-hide-descendants" : "auto"}
              accessibilityRole="button"
              accessibilityLabel="Report a problem"
              style={[styles.reportButton, lockedChoice === null && styles.reportButtonHidden]}
            >
              <Text style={styles.reportButtonText}>Report a problem</Text>
            </Pressable>

            <Pressable
              onPress={() => setProductFeedbackVisible(true)}
              style={styles.reportButton}
            >
              <Text style={styles.reportButtonText}>Help us improve</Text>
            </Pressable>
          </View>

          <ReportFeedbackModal
            visible={reportVisible}
            verb={question.verb}
            tense={question.tense}
            subject={question.subject}
            correctAnswer={question.correctAnswer}
            selectedAnswer={lockedChoice ?? ""}
            appVersion={appVersion}
            platform={platform}
            onClose={() => setReportVisible(false)}
          />

          <ProductFeedbackModal
            visible={productFeedbackVisible}
            screen="quiz"
            appVersion={appVersion}
            platform={platform}
            onClose={() => setProductFeedbackVisible(false)}
          />
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: spacing.md + insets.bottom }]}>
          <Pressable
            onPress={handleAdvance}
            disabled={lockedChoice === null}
            accessibilityRole="button"
            accessibilityLabel="Next"
            accessibilityState={{ disabled: lockedChoice === null }}
            style={({ pressed }) => [
              styles.nextButton,
              lockedChoice === null
                ? styles.nextButtonDisabled
                : pressed && { backgroundColor: colors.pressed },
            ]}
          >
            <Text style={[styles.nextButtonText, lockedChoice === null && styles.nextButtonTextDisabled]}>
              Next
            </Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  exitButtonText: {
    ...typography.body,
    color: colors.primary,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  footer: {
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.choicePressed,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  progressRow: {
    marginBottom: spacing.lg,
  },
  progressText: {
    ...typography.caption,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  questionBlock: {
    marginBottom: spacing.lg,
  },
  verbHeading: {
    ...typography.heading,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  metaRow: {
    ...typography.body,
    color: colors.text,
  },
  hintLine: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.sm,
  },
  choices: {
    gap: spacing.choiceGap,
  },
  choice: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  choiceText: {
    ...typography.body,
  },
  nextButton: {
    minHeight: 44,
    borderRadius: radius.control,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  nextButtonDisabled: {
    backgroundColor: colors.surface,
  },
  nextButtonTextDisabled: {
    color: colors.textSecondary,
  },
  nextButtonText: {
    ...typography.bodyStrong,
    color: colors.background,
  },
  feedbackRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  feedbackRowAfterExplanation: {
    marginTop: 0,
  },
  reportButton: {
    flex: 1,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  reportButtonHidden: {
    opacity: 0,
  },
  reportButtonText: {
    ...typography.body,
    color: colors.primary,
  },
});
