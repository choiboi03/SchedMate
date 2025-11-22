import React, { useState, useCallback } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { getSubtasks, getSubjects, getUserProfile } from "@/utils/storage";
import { DailySubtask, Subject, UserProfile } from "@/types";
import { getStartOfWeek, getEndOfWeek, getStartOfMonth, getEndOfMonth, formatTime } from "@/utils/dateUtils";
import { calculateWeeklyReport, calculateMonthlyReport } from "@/utils/analytics";

export default function ReportsScreen() {
  const { theme } = useTheme();
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [subtasks, setSubtasks] = useState<DailySubtask[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const loadData = async () => {
    const allSubtasks = await getSubtasks();
    setSubtasks(allSubtasks);
    const loadedSubjects = await getSubjects();
    setSubjects(loadedSubjects);
    const profile = await getUserProfile();
    setUserProfile(profile);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const getSubjectById = (id: string) => {
    return subjects.find((s) => s.id === id);
  };

  const report =
    period === "week"
      ? calculateWeeklyReport(subtasks, getStartOfWeek(), getEndOfWeek())
      : calculateMonthlyReport(subtasks, getStartOfMonth(), getEndOfMonth());

  const bestSubject = report.bestSubject ? getSubjectById(report.bestSubject) : null;

  return (
    <ScreenScrollView>
      <View style={styles.header}>
        <ThemedText style={[Typography.largeTitle, { color: theme.text }]}>
          리포트
        </ThemedText>
        <View style={styles.periodToggle}>
          <Pressable
            style={[
              styles.periodButton,
              period === "week" && { backgroundColor: theme.primary },
            ]}
            onPress={() => setPeriod("week")}
          >
            <ThemedText
              style={[Typography.caption, { color: period === "week" ? "#FFFFFF" : theme.text }]}
            >
              주간
            </ThemedText>
          </Pressable>
          <Pressable
            style={[
              styles.periodButton,
              period === "month" && { backgroundColor: theme.primary },
            ]}
            onPress={() => setPeriod("month")}
          >
            <ThemedText
              style={[Typography.caption, { color: period === "month" ? "#FFFFFF" : theme.text }]}
            >
              월간
            </ThemedText>
          </Pressable>
        </View>
      </View>

      <View style={[styles.statCard, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.circularProgress}>
          <ThemedText style={[Typography.largeTitle, { color: theme.primary }]}>
            {Math.round(report.completionRate)}%
          </ThemedText>
        </View>
        <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginTop: Spacing.md }]}>
          완료율
        </ThemedText>
      </View>

      <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.cardHeader}>
          <Feather name="clock" size={20} color={theme.primary} />
          <ThemedText style={[Typography.title, { color: theme.text, marginLeft: Spacing.sm }]}>
            학습 시간
          </ThemedText>
        </View>
        <View style={styles.statRow}>
          <View style={styles.stat}>
            <ThemedText style={[Typography.largeTitle, { color: theme.text }]}>
              {formatTime(report.totalMinutes)}
            </ThemedText>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              총
            </ThemedText>
          </View>
          <View style={styles.stat}>
            <ThemedText style={[Typography.largeTitle, { color: theme.text }]}>
              {formatTime(Math.round(report.averagePerDay))}
            </ThemedText>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              하루 평균
            </ThemedText>
          </View>
        </View>
      </View>

      {report.subjectBreakdown.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.cardHeader}>
            <Feather name="pie-chart" size={20} color={theme.primary} />
            <ThemedText style={[Typography.title, { color: theme.text, marginLeft: Spacing.sm }]}>
              과목별
            </ThemedText>
          </View>
          {report.subjectBreakdown.map((item) => {
            const subject = getSubjectById(item.subjectId);
            const percentage = report.totalMinutes > 0
              ? (item.minutes / report.totalMinutes) * 100
              : 0;

            return (
              <View key={item.subjectId} style={styles.subjectRow}>
                <View style={styles.subjectInfo}>
                  <View style={[styles.subjectDot, { backgroundColor: subject?.color }]} />
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {subject?.name || "알 수 없음"}
                  </ThemedText>
                </View>
                <View style={styles.subjectStats}>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {formatTime(item.minutes)}
                  </ThemedText>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                    {Math.round(percentage)}%
                  </ThemedText>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {userProfile && Object.keys(userProfile.completionHistory).length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.cardHeader}>
            <Feather name="activity" size={20} color={theme.primary} />
            <ThemedText style={[Typography.title, { color: theme.text, marginLeft: Spacing.sm }]}>
              문제당 평균 시간
            </ThemedText>
          </View>
          {Object.entries(userProfile.completionHistory)
            .filter(([_, data]) => data.totalAmount > 0)
            .map(([subjectId, data]) => {
              const subject = getSubjectById(subjectId);
              const avgMinutes = data.totalTime / data.totalAmount;

              return (
                <View key={subjectId} style={styles.subjectRow}>
                  <View style={styles.subjectInfo}>
                    <View style={[styles.subjectDot, { backgroundColor: subject?.color }]} />
                    <ThemedText style={[Typography.body, { color: theme.text }]}>
                      {subject?.name || "알 수 없음"}
                    </ThemedText>
                  </View>
                  <View style={styles.subjectStats}>
                    <ThemedText style={[Typography.body, { color: theme.text }]}>
                      {avgMinutes.toFixed(1)} 분/문제
                    </ThemedText>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                      {data.totalAmount} 문제
                    </ThemedText>
                  </View>
                </View>
              );
            })}
        </View>
      )}

      {bestSubject && (
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.cardHeader}>
            <Feather name="award" size={20} color={theme.success} />
            <ThemedText style={[Typography.title, { color: theme.text, marginLeft: Spacing.sm }]}>
              인사이트
            </ThemedText>
          </View>
          <ThemedText style={[Typography.body, { color: theme.text }]}>
            이번 {period === "week" ? "주간" : "월간"}의 최고 과목은{" "}
            <ThemedText style={[Typography.body, { color: theme.success, fontWeight: "600" }]}>
              {bestSubject.name}
            </ThemedText>
            입니다. 계속 열심히 하세요!
          </ThemedText>
        </View>
      )}

      {report.totalMinutes === 0 && (
        <View style={styles.emptyState}>
          <ThemedText style={[Typography.body, { color: theme.textSecondary, textAlign: "center" }]}>
            이번 {period === "week" ? "주간" : "월간"}의 학습 데이터가 없습니다.{"\n"}
            과제를 완료하면 분석 결과를 볼 수 있습니다!
          </ThemedText>
        </View>
      )}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  periodToggle: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  periodButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
  statCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.xl,
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  circularProgress: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 8,
    borderColor: "#E5E5E5",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  statRow: {
    flexDirection: "row",
    gap: Spacing.xl,
  },
  stat: {
    flex: 1,
  },
  subjectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  subjectInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  subjectDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.md,
  },
  subjectStats: {
    alignItems: "flex-end",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
});
