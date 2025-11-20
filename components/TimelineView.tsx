import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { ThemedText } from "./ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Typography } from "@/constants/theme";
import { DailySubtask, Subject } from "@/types";

interface TimelineViewProps {
  subtasks: DailySubtask[];
  subjects: Subject[];
}

export function TimelineView({ subtasks, subjects }: TimelineViewProps) {
  const { theme } = useTheme();

  const getSubjectById = (id: string) => subjects.find((s) => s.id === id);

  const hours = Array.from({ length: 24 }, (_, i) => i);

  const parseTime = (timeStr: string): number => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours + minutes / 60;
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollContainer}>
        <View style={styles.timelineContainer}>
          {hours.map((hour) => (
            <View key={hour} style={styles.hourRow}>
              <View style={styles.hourLabelContainer}>
                <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                  {hour}
                </ThemedText>
              </View>
              <View style={styles.hourLine} />
            </View>
          ))}

          {subtasks
            .filter((st) => st.startTime && st.endTime)
            .map((subtask) => {
              const subject = getSubjectById(subtask.subjectId);
              const startHour = parseTime(subtask.startTime!);
              const endHour = parseTime(subtask.endTime!);
              const duration = endHour - startHour;

              return (
                <View
                  key={subtask.id}
                  style={[
                    styles.timeBlock,
                    {
                      backgroundColor: subject?.color || theme.primary,
                      top: startHour * 60,
                      height: duration * 60,
                      opacity: subtask.isCompleted ? 0.6 : 0.9,
                    },
                  ]}
                />
              );
            })}
        </View>
      </ScrollView>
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
  hourLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  timeBlock: {
    position: "absolute",
    left: 45,
    right: Spacing.md,
    borderRadius: 4,
    minHeight: 30,
  },
});
