import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "./ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Typography } from "@/constants/theme";
import { DailySubtask, Subject, FixedSchedule } from "@/types";

interface TimelineViewProps {
  subtasks: DailySubtask[];
  subjects: Subject[];
  fixedSchedules?: FixedSchedule[];
  selectedDate?: Date;
}

export function TimelineView({ subtasks, subjects, fixedSchedules = [], selectedDate }: TimelineViewProps) {
  const { theme } = useTheme();

  const getSubjectById = (id: string) => subjects.find((s) => s.id === id);

  const HOUR_HEIGHT = 32;
  const START_HOUR = 5;
  const END_HOUR = 23;

  const parseTime = (timeStr: string): number => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours + minutes / 60;
  };

  const dayOfWeek = selectedDate ? selectedDate.getDay() : new Date().getDay();
  const dayFixedSchedules = fixedSchedules.filter((s) => s.dayOfWeek === dayOfWeek);

  const allItems = [
    ...dayFixedSchedules.map(s => ({ start: parseTime(s.startTime), end: parseTime(s.endTime) })),
    ...subtasks.filter(s => s.startTime && s.endTime).map(s => ({ start: parseTime(s.startTime!), end: parseTime(s.endTime!) }))
  ];

  const earlyItemsData = allItems.filter(item => item.start < START_HOUR);
  const lateItemsData = allItems.filter(item => item.end > END_HOUR);
  
  const earlyItems = earlyItemsData.length;
  const lateItems = lateItemsData.length;
  
  const earliestTime = earlyItems > 0 ? Math.min(...earlyItemsData.map(i => i.start)) : START_HOUR;
  const latestTime = lateItems > 0 ? Math.max(...lateItemsData.map(i => i.end)) : END_HOUR;
  
  const formatHour = (hour: number): string => {
    const h = Math.floor(hour);
    const m = Math.round((hour - h) * 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };
  
  const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => i + START_HOUR);

  return (
    <View style={styles.container}>
      {earlyItems > 0 && (
        <View style={styles.overflowBadge}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, fontSize: 10 }]}>
            {earlyItems} task{earlyItems > 1 ? 's' : ''} hidden ({formatHour(earliestTime)}-{formatHour(START_HOUR)})
          </ThemedText>
        </View>
      )}
      <ScrollView style={styles.scrollContainer}>
        <View style={[styles.timelineContainer, { height: hours.length * HOUR_HEIGHT }]}>
          {hours.map((hour, index) => (
            <View key={hour} style={[styles.hourRow, { height: HOUR_HEIGHT }]}>
              <View style={styles.hourLabelContainer}>
                <ThemedText style={[{ color: theme.textSecondary, fontSize: 10, fontFamily: "monospace" }]}>
                  {hour}
                </ThemedText>
              </View>
              <View style={styles.hourContent}>
                {Array.from({ length: 6 }, (_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.tenMinuteBlock,
                      i === 2 && { borderRightWidth: 0.5, borderRightColor: "#E2E8F0" },
                    ]}
                  />
                ))}
              </View>
            </View>
          ))}

          {dayFixedSchedules.map((schedule) => {
            const startHour = parseTime(schedule.startTime);
            const endHour = parseTime(schedule.endTime);
            
            if (endHour <= START_HOUR || startHour >= END_HOUR) return null;
            
            const clampedStart = Math.max(startHour, START_HOUR);
            const clampedEnd = Math.min(endHour, END_HOUR);
            const duration = clampedEnd - clampedStart;
            
            const isClippedTop = startHour < START_HOUR;
            const isClippedBottom = endHour > END_HOUR;

            return (
              <View
                key={`fixed-${schedule.id}`}
                style={[
                  styles.timeBlock,
                  {
                    backgroundColor: "#E0E0E0",
                    top: (clampedStart - START_HOUR) * HOUR_HEIGHT,
                    height: duration * HOUR_HEIGHT,
                    zIndex: 1,
                  },
                ]}
              >
                {isClippedTop && (
                  <View style={styles.clipIndicator}>
                    <Feather name="chevron-up" size={12} color="#9E9E9E" />
                  </View>
                )}
                {isClippedBottom && (
                  <View style={[styles.clipIndicator, { bottom: 0, top: undefined }]}>
                    <Feather name="chevron-down" size={12} color="#9E9E9E" />
                  </View>
                )}
              </View>
            );
          })}

          {subtasks
            .filter((st) => st.startTime && st.endTime)
            .map((subtask) => {
              const subject = getSubjectById(subtask.subjectId);
              const startHour = parseTime(subtask.startTime!);
              const endHour = parseTime(subtask.endTime!);
              
              if (endHour <= START_HOUR || startHour >= END_HOUR) return null;
              
              const clampedStart = Math.max(startHour, START_HOUR);
              const clampedEnd = Math.min(endHour, END_HOUR);
              const duration = clampedEnd - clampedStart;
              
              const isClippedTop = startHour < START_HOUR;
              const isClippedBottom = endHour > END_HOUR;
              const isCompleted = subtask.isCompleted && subtask.actualStartTime && subtask.actualEndTime;

              return (
                <View
                  key={`task-${subtask.id}`}
                  style={[
                    styles.timeBlock,
                    {
                      backgroundColor: isCompleted ? (subject?.color || theme.primary) : "transparent",
                      borderWidth: isCompleted ? 0 : 1,
                      borderColor: isCompleted ? "transparent" : (subject?.color || theme.primary),
                      top: (clampedStart - START_HOUR) * HOUR_HEIGHT,
                      height: duration * HOUR_HEIGHT,
                      opacity: 0.8,
                      zIndex: 2,
                    },
                  ]}
                >
                  {isClippedTop && (
                    <View style={styles.clipIndicator}>
                      <Feather name="chevron-up" size={12} color={subject?.color || theme.primary} />
                    </View>
                  )}
                  {isClippedBottom && (
                    <View style={[styles.clipIndicator, { bottom: 0, top: undefined }]}>
                      <Feather name="chevron-down" size={12} color={subject?.color || theme.primary} />
                    </View>
                  )}
                </View>
              );
            })}
        </View>
      </ScrollView>
      {lateItems > 0 && (
        <View style={styles.overflowBadge}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, fontSize: 10 }]}>
            {lateItems} task{lateItems > 1 ? 's' : ''} hidden ({formatHour(END_HOUR)}-{formatHour(latestTime)})
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 400,
  },
  scrollContainer: {
    flex: 1,
  },
  timelineContainer: {
    position: "relative",
    height: 24 * 60,
    paddingLeft: 40,
  },
  hourRow: {
    height: 60,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  hourLabelContainer: {
    position: "absolute",
    left: 0,
    width: 30,
    alignItems: "flex-end",
    paddingRight: Spacing.xs,
  },
  hourContent: {
    flex: 1,
    flexDirection: "row",
    gap: 1,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 1,
  },
  tenMinuteBlock: {
    flex: 1,
    backgroundColor: "rgba(248,250,252,0.5)",
    borderRadius: 6,
    height: 31,
  },
  timeBlock: {
    position: "absolute",
    left: 30,
    right: Spacing.md,
    borderRadius: 6,
    minHeight: 20,
  },
  overflowBadge: {
    backgroundColor: "rgba(248,250,252,0.9)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 4,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  clipIndicator: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    height: 16,
    zIndex: 3,
  },
});
