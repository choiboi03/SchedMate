import React, { useRef, useState } from "react";
import { View, StyleSheet, Modal, Pressable, Dimensions, ScrollView, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface TutorialModalProps {
  visible: boolean;
  onClose: () => void;
}

const TUTORIAL_SLIDES = [
  {
    icon: "check-circle" as const,
    title: "SchedMate에 오신 것을 환영합니다!",
    description: "스마트한 학습 계획으로\n목표를 달성하세요",
    details: "SchedMate는 여러분의 학습 과제를 자동으로 분배하고, 완료 기록을 추적하며, 학습 패턴을 분석해드립니다.",
  },
  {
    icon: "plus-circle" as const,
    title: "1단계: 과제 추가하기",
    description: "시간 기반 또는 문제 수 기반으로\n과제를 추가하세요",
    details: "• 시간 기반: 총 학습 시간 입력\n• 문제 수 기반: 풀어야 할 문제 개수 입력\n• 기간과 요일을 선택하면 자동으로 분배됩니다",
  },
  {
    icon: "calendar" as const,
    title: "2단계: 자동 분배 시스템",
    description: "과제가 최적의 일정으로\n자동 배치됩니다",
    details: "• 깨어있는 시간 - 고정 일정 = 가용 시간\n• 각 날짜의 가용 시간 비율로 과제 분배\n• 플래너에서 일간/주간/월간 일정 확인",
  },
  {
    icon: "check" as const,
    title: "3단계: 오늘 할 일 완료",
    description: "실제 공부한 시간과\n완료한 양을 기록하세요",
    details: "• 완료 버튼으로 시작/종료 시간 입력\n• 실제로 푼 문제 수 기록\n• 메모 작성으로 학습 소감 남기기",
  },
  {
    icon: "bar-chart-2" as const,
    title: "4단계: 학습 분석 확인",
    description: "리포트에서 여러분의\n학습 패턴을 확인하세요",
    details: "• 주간/월간 완료율 및 총 학습 시간\n• 과목별 학습 시간 분석\n• 문제당 평균 시간으로 학습 속도 파악",
  },
  {
    icon: "star" as const,
    title: "학습 계획 팁",
    description: "SchedMate를 효과적으로\n활용하는 방법",
    details: "• 설정에서 수면 시간과 고정 일정을 입력하세요\n• 매일 완료 기록을 남기면 더 정확한 분배가 가능합니다\n• 플래너에서 과제를 클릭하여 언제든 수정할 수 있습니다\n• 리포트를 통해 학습 습관을 개선하세요",
  },
];

export function TutorialModal({ visible, onClose }: TutorialModalProps) {
  const { theme } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [currentPage, setCurrentPage] = useState(0);

  const handleNext = () => {
    if (currentPage < TUTORIAL_SLIDES.length - 1) {
      const nextPage = currentPage + 1;
      scrollRef.current?.scrollTo({ x: SCREEN_WIDTH * nextPage, animated: true });
    } else {
      handleClose();
    }
  };

  const handleClose = () => {
    setCurrentPage(0);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
    onClose();
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const page = Math.round(offsetX / SCREEN_WIDTH);
    setCurrentPage(page);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <ThemedView style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={styles.header}>
          <Pressable onPress={handleClose} style={styles.skipButton}>
            <ThemedText style={[Typography.body, { color: theme.textSecondary }]}>
              건너뛰기
            </ThemedText>
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          style={styles.pager}
        >
          {TUTORIAL_SLIDES.map((slide, index) => (
            <View key={index} style={[styles.slide, { width: SCREEN_WIDTH }]}>
              <View style={styles.content}>
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <Feather name={slide.icon} size={64} color={theme.primary} />
                </View>

                <ThemedText
                  style={[
                    Typography.largeTitle,
                    { color: theme.text, textAlign: "center", marginTop: Spacing.xl },
                  ]}
                >
                  {slide.title}
                </ThemedText>

                <ThemedText
                  style={[
                    Typography.title,
                    {
                      color: theme.textSecondary,
                      textAlign: "center",
                      marginTop: Spacing.md,
                    },
                  ]}
                >
                  {slide.description}
                </ThemedText>

                <View
                  style={[
                    styles.detailsBox,
                    { backgroundColor: theme.backgroundDefault, marginTop: Spacing.xxl },
                  ]}
                >
                  <ThemedText
                    style={[Typography.body, { color: theme.text, lineHeight: 24 }]}
                  >
                    {slide.details}
                  </ThemedText>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.pagination}>
            {TUTORIAL_SLIDES.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      index === currentPage ? theme.primary : theme.backgroundSecondary,
                  },
                ]}
              />
            ))}
          </View>

          <Pressable
            style={[styles.nextButton, { backgroundColor: theme.primary }]}
            onPress={handleNext}
          >
            <ThemedText style={[Typography.body, { color: "#FFFFFF", fontWeight: "600" }]}>
              {currentPage === TUTORIAL_SLIDES.length - 1 ? "시작하기" : "다음"}
            </ThemedText>
            <Feather
              name={currentPage === TUTORIAL_SLIDES.length - 1 ? "check" : "arrow-right"}
              size={20}
              color="#FFFFFF"
              style={{ marginLeft: Spacing.sm }}
            />
          </Pressable>
        </View>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.md,
    alignItems: "flex-end",
  },
  skipButton: {
    padding: Spacing.sm,
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  content: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: "center",
    alignItems: "center",
  },
  detailsBox: {
    width: "100%",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.lg,
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  nextButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
});
