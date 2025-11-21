import React, { useMemo } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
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

interface TimeItem {
  id: string;
  start: number;
  end: number;
  type: "fixed" | "task";
  color?: string;
  subject?: Subject;
  isCompleted?: boolean;
}

export function TimelineView({ subtasks, subjects, fixedSchedules = [], selectedDate }: TimelineViewProps) {
  const { theme } = useTheme();

  const getSubjectById = (id: string) => subjects.find((s) => s.id === id);

  const parseTime = (timeStr: string): number => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours + minutes / 60;
  };

  const formatHour = (hour: number): string => {
    const h = Math.floor(hour);
    return h.toString().padStart(2, '0');
  };

  const dayOfWeek = selectedDate ? selectedDate.getDay() : new Date().getDay();
  const dayFixedSchedules = fixedSchedules.filter((s) => s.dayOfWeek === dayOfWeek);

  const timeItems = useMemo(() => {
    const items: TimeItem[] = [];

    dayFixedSchedules.forEach((schedule) => {
      items.push({
        id: `fixed-${schedule.id}`,
        start: parseTime(schedule.startTime),
        end: parseTime(schedule.endTime),
        type: "fixed",
        color: "#D1D5DB",
      });
    });

    subtasks
      .filter((st) => st.startTime && st.endTime)
      .forEach((subtask) => {
        const subject = getSubjectById(subtask.subjectId);
        items.push({
          id: `task-${subtask.id}`,
          start: parseTime(subtask.startTime!),
          end: parseTime(subtask.endTime!),
          type: "task",
          color: subject?.color || theme.primary,
          subject,
          isCompleted: subtask.isCompleted,
        });
      });

    return items;
  }, [subtasks, dayFixedSchedules, subjects, theme.primary]);

  const { startHour, endHour, tasksWithLanes, fixedScheduleItems } = useMemo(() => {
    if (timeItems.length === 0) {
      return {
        startHour: 9,
        endHour: 22,
        tasksWithLanes: [],
        fixedScheduleItems: [],
      };
    }

    const minStart = Math.min(...timeItems.map((i) => i.start));
    const maxEnd = Math.max(...timeItems.map((i) => i.end));

    const start = Math.max(0, Math.floor(minStart - 0.5));
    const end = Math.min(24, Math.ceil(maxEnd + 0.5));

    const tasks = timeItems.filter((item) => item.type === "task");
    const fixed = timeItems.filter((item) => item.type === "fixed");

    const sortedTasks = [...tasks].sort((a, b) => a.start - b.start || a.end - b.end);
    
    const tasksWithOverlaps = sortedTasks.map((task) => {
      const overlappingTasks = sortedTasks.filter(
        (other) =>
          other.id !== task.id &&
          !(other.end <= task.start || other.start >= task.end)
      );

      const allOverlapping = [task, ...overlappingTasks].sort(
        (a, b) => a.start - b.start || a.end - b.end
      );
      const laneIndex = allOverlapping.findIndex((t) => t.id === task.id);
      const totalLanes = allOverlapping.length;

      return {
        ...task,
        lane: laneIndex,
        totalLanes,
      };
    });

    return {
      startHour: start,
      endHour: end,
      tasksWithLanes: tasksWithOverlaps,
      fixedScheduleItems: fixed,
    };
  }, [timeItems]);

  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => i + startHour);
  const HOUR_HEIGHT = 60;
  const AXIS_WIDTH = 40;

  return (
    <ScrollView style={styles.scrollContainer}>
      <View style={[styles.container, { height: hours.length * HOUR_HEIGHT }]}>
        <View style={[styles.axis, { width: AXIS_WIDTH }]}>
          {hours.map((hour, index) => (
            <View key={hour} style={[styles.hourMark, { height: HOUR_HEIGHT }]}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, fontSize: 11, fontFamily: "monospace" }]}>
                {formatHour(hour)}
              </ThemedText>
              <View style={[styles.tickLine, { backgroundColor: theme.border }]} />
            </View>
          ))}
          <View style={[styles.spine, { backgroundColor: theme.border }]} />
        </View>

        <View style={styles.barsContainer}>
          {fixedScheduleItems.map((item) => {
            const topPosition = (item.start - startHour) * HOUR_HEIGHT;
            const barHeight = (item.end - item.start) * HOUR_HEIGHT;

            return (
              <View
                key={item.id}
                style={[
                  styles.timeBar,
                  {
                    top: topPosition,
                    height: barHeight,
                    left: 0,
                    width: "100%",
                    backgroundColor: item.color,
                    opacity: 0.3,
                    zIndex: 1,
                  },
                ]}
              />
            );
          })}

          {tasksWithLanes.map((item) => {
            const topPosition = (item.start - startHour) * HOUR_HEIGHT;
            const barHeight = (item.end - item.start) * HOUR_HEIGHT;
            const laneWidth = item.totalLanes > 0 ? 100 / item.totalLanes : 100;
            const leftOffset = item.lane * laneWidth;

            const opacity = item.isCompleted ? 0.7 : 0.5;

            return (
              <View
                key={item.id}
                style={[
                  styles.timeBar,
                  {
                    top: topPosition,
                    height: barHeight,
                    left: `${leftOffset}%`,
                    width: `${laneWidth}%`,
                    backgroundColor: item.color,
                    opacity,
                    zIndex: 2,
                    paddingHorizontal: item.totalLanes > 2 ? Spacing.xs : Spacing.sm,
                  },
                ]}
              >
                {barHeight >= 30 && item.subject && (
                  <ThemedText
                    style={[
                      Typography.caption,
                      {
                        color: "#FFFFFF",
                        fontSize: item.totalLanes > 2 ? 9 : 11,
                        fontWeight: "600",
                        textAlign: "center",
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {item.subject.name}
                  </ThemedText>
                )}
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
  },
  container: {
    flexDirection: "row",
    position: "relative",
  },
  axis: {
    position: "relative",
  },
  spine: {
    position: "absolute",
    left: 38,
    top: 0,
    bottom: 0,
    width: 2,
  },
  hourMark: {
    justifyContent: "flex-start",
    alignItems: "flex-start",
    paddingTop: 2,
  },
  tickLine: {
    position: "absolute",
    left: 38,
    top: 0,
    width: 8,
    height: 2,
  },
  barsContainer: {
    flex: 1,
    position: "relative",
    marginLeft: Spacing.xs,
  },
  timeBar: {
    position: "absolute",
    right: Spacing.sm,
    borderRadius: 8,
    paddingVertical: Spacing.xs,
    justifyContent: "center",
    alignItems: "center",
  },
});
