import React from "react";
import { View, StyleSheet, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { DailySubtask, Subject } from "@/types";
import { Spacing, Typography } from "@/constants/theme";

interface ShareableDailyViewProps {
  selectedDate: Date;
  subtasks: DailySubtask[];
  subjects: Subject[];
  totalMinutes: number;
}

export const ShareableDailyView = React.forwardRef<View, ShareableDailyViewProps>(
  ({ selectedDate, subtasks, subjects, totalMinutes }, ref) => {
    const getSubjectById = (id: string) => subjects.find((s) => s.id === id);

    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const day = date.getDate().toString().padStart(2, "0");
      const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
      const weekday = weekdays[date.getDay()];
      return `${year}.${month}.${day}(${weekday})`;
    };

    const formatMinutes = (minutes: number) => {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      if (hours === 0) return `${mins}분`;
      if (mins === 0) return `${hours}시간`;
      return `${hours}시간 ${mins}분`;
    };

    const parseTime = (timeStr: string): number => {
      const [hours, minutes] = timeStr.split(":").map(Number);
      return hours * 60 + minutes;
    };

    const scheduledSubtasks = subtasks.filter((st) => st.startTime && st.endTime);

    const timelineItems = scheduledSubtasks.map((subtask) => {
      const subject = getSubjectById(subtask.subjectId);
      const startTimeToUse = subtask.isCompleted && subtask.actualStartTime 
        ? subtask.actualStartTime 
        : subtask.startTime!;
      const endTimeToUse = subtask.isCompleted && subtask.actualEndTime 
        ? subtask.actualEndTime 
        : subtask.endTime!;
      
      const startMinutes = parseTime(startTimeToUse);
      const endMinutes = parseTime(endTimeToUse);
      const durationMinutes = endMinutes - startMinutes;

      return {
        id: subtask.id,
        subject: subject?.name || "과목",
        color: subject?.color || "#5B9FED",
        startTime: startTimeToUse,
        endTime: endTimeToUse,
        startMinutes,
        durationMinutes,
        isCompleted: subtask.isCompleted,
      };
    }).sort((a, b) => a.startMinutes - b.startMinutes);

    const earliestTime = timelineItems.length > 0 
      ? Math.min(...timelineItems.map((item) => item.startMinutes))
      : 9 * 60;
    const latestTime = timelineItems.length > 0 
      ? Math.max(...timelineItems.map((item) => item.startMinutes + item.durationMinutes))
      : 22 * 60;

    const timelineSpan = latestTime - earliestTime || 60;
    const TIMELINE_HEIGHT = 800;

    return (
      <View ref={ref} style={styles.container}>
        <LinearGradient
          colors={["#E6D5FF", "#FFD6E8", "#FFF4C1"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
              <Text style={styles.totalTimeText}>
                총 {formatMinutes(totalMinutes)}
              </Text>
            </View>

            <View style={styles.card}>
              {timelineItems.length > 0 ? (
                <View style={styles.timelineContainer}>
                  {timelineItems.map((item, index) => {
                    const topPosition = ((item.startMinutes - earliestTime) / timelineSpan) * TIMELINE_HEIGHT;
                    const barHeight = (item.durationMinutes / timelineSpan) * TIMELINE_HEIGHT;

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.timelineBar,
                          {
                            top: topPosition,
                            height: Math.max(barHeight, 40),
                            backgroundColor: item.color,
                            opacity: item.isCompleted ? 0.9 : 0.6,
                          },
                        ]}
                      >
                        <Text style={styles.timelineSubject} numberOfLines={1}>
                          {item.subject}
                        </Text>
                        <Text style={styles.timelineTime}>
                          {item.startTime} - {item.endTime}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>오늘은 공부 계획이 없어요</Text>
                </View>
              )}
            </View>

            <View style={styles.footer}>
              <Text style={styles.appName}>SchedMate</Text>
              <Text style={styles.tagline}>나만의 스마트 학습 플래너</Text>
            </View>
          </View>
        </LinearGradient>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    width: 1080,
    height: 1920,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 60,
    paddingTop: 120,
    paddingBottom: 80,
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  dateText: {
    fontSize: 48,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 16,
    textShadowColor: "rgba(0, 0, 0, 0.1)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  totalTimeText: {
    fontSize: 36,
    fontWeight: "600",
    color: "#FFFFFF",
    textShadowColor: "rgba(0, 0, 0, 0.1)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  card: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 40,
    padding: 40,
    marginVertical: 40,
  },
  timelineContainer: {
    flex: 1,
    position: "relative",
  },
  timelineBar: {
    position: "absolute",
    left: 0,
    right: 0,
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 16,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  timelineSubject: {
    fontSize: 28,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  timelineTime: {
    fontSize: 20,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.9)",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 32,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.7)",
  },
  footer: {
    alignItems: "center",
    marginTop: 40,
  },
  appName: {
    fontSize: 52,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 12,
    letterSpacing: 1,
    textShadowColor: "rgba(0, 0, 0, 0.15)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 6,
  },
  tagline: {
    fontSize: 24,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.85)",
  },
});
