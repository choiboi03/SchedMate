import React, { useState, useCallback, useMemo, useRef } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  FlatList,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import SegmentedControl from "@react-native-segmented-control/segmented-control";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { TimelineView } from "@/components/TimelineView";
import { ShareableDailyView } from "@/components/ShareableDailyView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { getSubtasks, getSubjects, getFixedSchedules, getUserProfile, getTasks, getCompletionRecords } from "@/utils/storage";
import { DailySubtask, Subject, FixedSchedule, UserProfile, Task, CompletionRecord } from "@/types";
import type { RootStackParamList } from "@/navigation/RootNavigator";
import {
  getStartOfWeek,
  getEndOfWeek,
  getStartOfMonth,
  getEndOfMonth,
  getMonthName,
  getDaysInMonth,
  formatTime,
} from "@/utils/dateUtils";
import { getSubtasksForDateRange, assignTimeSlotsToSubtasks } from "@/utils/taskDistribution";
import { Feather } from "@expo/vector-icons";
import ViewShot from "react-native-view-shot";
import * as Sharing from "expo-sharing";

type ViewMode = "Daily" | "Weekly" | "Monthly" | "Yearly";

export default function PlannerScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [viewMode, setViewMode] = useState<ViewMode>("Daily");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [subtasks, setSubtasks] = useState<DailySubtask[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [fixedSchedules, setFixedSchedules] = useState<FixedSchedule[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedCompletionLog, setSelectedCompletionLog] = useState<CompletionRecord | null>(null);
  const [logModalVisible, setLogModalVisible] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const shareableViewRef = useRef<any>(null);

  const loadData = async () => {
    const allSubtasks = await getSubtasks();
    setSubtasks(allSubtasks);
    const loadedSubjects = await getSubjects();
    setSubjects(loadedSubjects);
    const loadedSchedules = await getFixedSchedules();
    setFixedSchedules(loadedSchedules);
    const loadedProfile = await getUserProfile();
    setUserProfile(loadedProfile);
    const loadedTasks = await getTasks();
    setTasks(loadedTasks);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const formatDateToISO = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getSubjectById = (id: string) => {
    return subjects.find((s) => s.id === id);
  };

  const getDayOfWeek = (date: Date): string => {
    const daysKorean = ["일", "월", "화", "수", "목", "금", "토"];
    return daysKorean[date.getDay()];
  };

  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}.${month}.${day}(${getDayOfWeek(date)})`;
  };

  const formatTimeHMS = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    const secs = Math.floor((minutes % 1) * 60);
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const formatTotalTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    return `${hours}H ${mins}M`;
  };

  const navigateToDate = (date: Date, targetViewMode: ViewMode = "Daily") => {
    const normalizedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    setSelectedDate(normalizedDate);
    setViewMode(targetViewMode);
  };

  const handleShareDaily = async () => {
    try {
      setIsSharing(true);

      if (!shareableViewRef.current) {
        Alert.alert("오류", "공유 이미지를 생성할 수 없습니다.");
        return;
      }

      const uri = await (shareableViewRef.current as any).capture();

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert("공유 불가", "이 기기에서는 공유 기능을 사용할 수 없습니다.");
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: "오늘의 학습 플랜 공유",
      });
    } catch (error) {
      console.error("공유 중 오류:", error);
      Alert.alert("공유 실패", "이미지를 공유하는 중 문제가 발생했습니다.");
    } finally {
      setIsSharing(false);
    }
  };

  const dailyScheduledSubtasks = useMemo(() => {
    const todayStr = formatDateToISO(selectedDate);
    const daySubtasksOnly = subtasks.filter((s) => s.date === todayStr);
    
    const defaultSchedule = {
      sunday: { wakeUp: "09:00", sleep: "22:00" },
      monday: { wakeUp: "07:00", sleep: "23:00" },
      tuesday: { wakeUp: "07:00", sleep: "23:00" },
      wednesday: { wakeUp: "07:00", sleep: "23:00" },
      thursday: { wakeUp: "07:00", sleep: "23:00" },
      friday: { wakeUp: "07:00", sleep: "23:00" },
      saturday: { wakeUp: "09:00", sleep: "22:00" },
    };
    
    const weeklySleepSchedule = userProfile?.weeklySleepSchedule || defaultSchedule;
    
    return assignTimeSlotsToSubtasks(
      daySubtasksOnly,
      selectedDate,
      weeklySleepSchedule,
      fixedSchedules
    );
  }, [selectedDate, subtasks, userProfile, fixedSchedules]);

  const renderDaily = () => {
    const dailySubtasks = dailyScheduledSubtasks;
    
    const totalMinutes = dailySubtasks.reduce((sum, st) => sum + st.assignedMinutes, 0);

    const dayOfWeek = selectedDate.getDay();
    const dayFixedSchedules = fixedSchedules.filter((s) => s.dayOfWeek === dayOfWeek);
    const hasContent = dailySubtasks.length > 0 || dayFixedSchedules.length > 0;

    if (!hasContent) {
      return (
        <View style={styles.emptyState}>
          <ThemedText style={[Typography.body, { color: theme.textSecondary }]}>
            이 날에 예정된 과제가 없습니다
          </ThemedText>
        </View>
      );
    }

    const subjectGroups = dailySubtasks.reduce((acc, subtask) => {
      const subject = getSubjectById(subtask.subjectId);
      const task = tasks.find((t) => t.id === subtask.taskId);
      const displayName = task?.taskName || subject?.name || "알 수 없음";
      if (!acc[displayName]) {
        acc[displayName] = { 
          color: subject?.color, 
          totalMinutes: 0,
          firstSubtask: subtask,
          subjectName: subject?.name
        };
      }
      return acc;
    }, {} as Record<string, { color?: string; totalMinutes: number; firstSubtask: DailySubtask; subjectName?: string }>);

    dailySubtasks.forEach(subtask => {
      if (subtask.isCompleted && subtask.completedMinutes) {
        const subject = getSubjectById(subtask.subjectId);
        const task = tasks.find((t) => t.id === subtask.taskId);
        const displayName = task?.taskName || subject?.name || "알 수 없음";
        if (subjectGroups[displayName]) {
          subjectGroups[displayName].totalMinutes += subtask.completedMinutes;
        }
      }
    });

    return (
      <View style={styles.dailyContainer}>
        <View style={styles.dailyHeader}>
          <View style={{ flex: 1 }}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs, fontSize: 10 }]}>
              년/월/일
            </ThemedText>
            <ThemedText style={[Typography.largeTitle, { color: theme.text, fontSize: 28, fontWeight: "600" }]}>
              {formatDate(selectedDate)}
            </ThemedText>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs, fontSize: 10 }]}>
              총 시간
            </ThemedText>
            <ThemedText style={[Typography.largeTitle, { color: theme.primary, fontSize: 28, fontWeight: "600" }]}>
              {formatTotalTime(totalMinutes)}
            </ThemedText>
          </View>
          <Pressable
            style={[styles.shareButton, { backgroundColor: theme.primary }]}
            onPress={handleShareDaily}
            disabled={isSharing}
          >
            {isSharing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Feather name="share-2" size={20} color="#FFFFFF" />
            )}
          </Pressable>
        </View>

        <View style={styles.dailyContent}>
          <View style={styles.timersSection}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.lg, fontSize: 11, fontWeight: "600", letterSpacing: 0.5 }]}>
              할 일
            </ThemedText>
            {Object.entries(subjectGroups).map(([name, data]) => {
              const handlePress = async () => {
                if (data.firstSubtask.isCompleted) {
                  const records = await getCompletionRecords();
                  const log = records.find((r) => r.subtaskId === data.firstSubtask.id);
                  if (log) {
                    setSelectedCompletionLog(log);
                    setLogModalVisible(true);
                  }
                } else {
                  const task = tasks.find((t) => t.id === data.firstSubtask.taskId);
                  if (task) {
                    navigation.navigate("AddTaskModal", { editTask: task });
                  }
                }
              };

              return (
                <Pressable key={name} style={styles.timerItem} onPress={handlePress}>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                    <View style={[styles.colorBar, { backgroundColor: data.color }]} />
                    <ThemedText style={[Typography.body, { color: theme.text, fontSize: 14 }]}>
                      {name}
                    </ThemedText>
                  </View>
                  <ThemedText style={[Typography.body, { color: theme.textSecondary, fontSize: 14, fontFamily: "monospace", textAlign: "right" }]}>
                    {formatTimeHMS(data.totalMinutes)}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.timetableSection}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.lg, fontSize: 11, fontWeight: "600", letterSpacing: 0.5 }]}>
              시간표
            </ThemedText>
            <TimelineView subtasks={dailySubtasks} subjects={subjects} fixedSchedules={fixedSchedules} selectedDate={selectedDate} />
          </View>
        </View>
      </View>
    );
  };

  const renderWeekly = () => {
    const startOfWeek = getStartOfWeek(selectedDate);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(date.getDate() + i);
      return date;
    });

    return (
      <View style={styles.weekGrid}>
        {weekDays.map((day, index) => {
          const dayStr = formatDateToISO(day);
          const daySubtasks = subtasks.filter((s) => s.date === dayStr);
          const isSelected = dayStr === formatDateToISO(selectedDate);
          const dayName = ["일", "월", "화", "수", "목", "금", "토"][day.getDay()];

          return (
            <Pressable
              key={index}
              style={[
                styles.weekColumn,
                isSelected && { backgroundColor: theme.backgroundSecondary, borderRadius: BorderRadius.md }
              ]}
              onPress={() => navigateToDate(day)}
            >
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                {dayName}
              </ThemedText>
              <ThemedText style={[Typography.small, { color: theme.text, marginBottom: Spacing.sm, fontWeight: isSelected ? "600" : "400" }]}>
                {day.getDate()}
              </ThemedText>
              {daySubtasks.map((subtask, idx) => {
                const subject = getSubjectById(subtask.subjectId);
                return (
                  <View
                    key={idx}
                    style={[
                      styles.weekTask,
                      { backgroundColor: subject?.color, marginBottom: Spacing.xs },
                    ]}
                  />
                );
              })}
            </Pressable>
          );
        })}
      </View>
    );
  };

  const renderMonthly = () => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = new Date(year, month, 1).getDay();
    const selectedDateStr = formatDateToISO(selectedDate);

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    return (
      <View>
        <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
          {getMonthName(month)} {year}
        </ThemedText>
        <View style={styles.calendarGrid}>
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
            <View key={index} style={styles.calendarCell}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                {day}
              </ThemedText>
            </View>
          ))}
          {days.map((day, index) => {
            if (day === null) {
              return <View key={index} style={styles.calendarCell} />;
            }

            const date = new Date(year, month, day);
            const dateStr = formatDateToISO(date);
            const daySubtasks = subtasks.filter((s) => s.date === dateStr);
            const isSelected = dateStr === selectedDateStr;

            return (
              <Pressable
                key={index}
                style={[
                  styles.calendarCell,
                  isSelected && { backgroundColor: theme.backgroundSecondary, borderRadius: BorderRadius.sm }
                ]}
                onPress={() => navigateToDate(date)}
              >
                <ThemedText style={[Typography.small, { color: theme.text, fontWeight: isSelected ? "600" : "400" }]}>{day}</ThemedText>
                {daySubtasks.length > 0 && (
                  <View style={styles.dotRow}>
                    {daySubtasks.slice(0, 3).map((subtask, idx) => {
                      const subject = getSubjectById(subtask.subjectId);
                      return (
                        <View
                          key={idx}
                          style={[styles.calendarDot, { backgroundColor: subject?.color }]}
                        />
                      );
                    })}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  const renderYearly = () => {
    const year = selectedDate.getFullYear();
    const months = Array.from({ length: 12 }, (_, i) => i);
    const selectedMonth = selectedDate.getMonth();
    const selectedYear = selectedDate.getFullYear();

    return (
      <View>
        <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
          {year}
        </ThemedText>
        <View style={styles.yearlyGrid}>
          {months.map((month) => {
            const startOfMonth = new Date(year, month, 1);
            const endOfMonth = new Date(year, month + 1, 0);
            const monthSubtasks = getSubtasksForDateRange(subtasks, startOfMonth, endOfMonth);
            const completedCount = monthSubtasks.filter((s) => s.isCompleted).length;
            const intensity = monthSubtasks.length > 0 ? completedCount / monthSubtasks.length : 0;
            const isSelected = selectedMonth === month && selectedYear === year;

            return (
              <Pressable
                key={month}
                style={[
                  styles.yearlyMonth,
                  isSelected && { backgroundColor: theme.backgroundSecondary, borderRadius: BorderRadius.md, padding: Spacing.sm }
                ]}
                onPress={() => navigateToDate(startOfMonth, "Monthly")}
              >
                <ThemedText style={[Typography.caption, { color: theme.textSecondary, fontWeight: isSelected ? "600" : "400" }]}>
                  {getMonthName(month).slice(0, 3)}
                </ThemedText>
                <View
                  style={[
                    styles.yearlyBar,
                    {
                      backgroundColor: theme.primary,
                      opacity: intensity,
                      height: Math.max(4, intensity * 40),
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <ThemedView style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
      <View style={[styles.header, { backgroundColor: theme.backgroundDefault }]}>
        <SegmentedControl
          values={["일간", "주간", "월간", "연간"]}
          selectedIndex={["Daily", "Weekly", "Monthly", "Yearly"].indexOf(viewMode)}
          onChange={(event: any) => {
            const index = event.nativeEvent.selectedSegmentIndex;
            setViewMode(["Daily", "Weekly", "Monthly", "Yearly"][index] as ViewMode);
          }}
          style={styles.segmented}
        />
      </View>

      <ScreenScrollView>
        {viewMode === "Daily" && renderDaily()}
        {viewMode === "Weekly" && renderWeekly()}
        {viewMode === "Monthly" && renderMonthly()}
        {viewMode === "Yearly" && renderYearly()}
      </ScreenScrollView>

      <Modal
        visible={logModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setLogModalVisible(false)}
      >
        <ThemedView style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
          <View style={[styles.modalHeader, { backgroundColor: theme.backgroundDefault, borderBottomColor: theme.border }]}>
            <ThemedText style={[Typography.title, { color: theme.text }]}>완료 기록</ThemedText>
            <Pressable onPress={() => setLogModalVisible(false)} hitSlop={8}>
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          <ScreenScrollView>
            {selectedCompletionLog && (
              <View style={{ padding: Spacing.lg }}>
                <View style={[styles.logSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                    날짜
                  </ThemedText>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {selectedCompletionLog.date}
                  </ThemedText>
                </View>

                <View style={[styles.logSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                    시간대
                  </ThemedText>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {selectedCompletionLog.startTime} - {selectedCompletionLog.endTime}
                  </ThemedText>
                </View>

                <View style={[styles.logSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                    소요 시간
                  </ThemedText>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {selectedCompletionLog.timeSpent}분
                  </ThemedText>
                </View>

                <View style={[styles.logSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                    완료량
                  </ThemedText>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {selectedCompletionLog.amountDone}
                  </ThemedText>
                </View>

                {selectedCompletionLog.notes && (
                  <View style={[styles.logSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                      메모
                    </ThemedText>
                    <ThemedText style={[Typography.body, { color: theme.text }]}>
                      {selectedCompletionLog.notes}
                    </ThemedText>
                  </View>
                )}
              </View>
            )}
          </ScreenScrollView>
        </ThemedView>
      </Modal>

      <View style={styles.hiddenShareView}>
        <ViewShot ref={shareableViewRef as any} options={{ format: "png", quality: 1.0 }}>
          <ShareableDailyView
            selectedDate={selectedDate}
            subtasks={dailyScheduledSubtasks}
            subjects={subjects}
            totalMinutes={dailyScheduledSubtasks.reduce((sum, st) => sum + st.assignedMinutes, 0)}
          />
        </ViewShot>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  segmented: {
    height: 36,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
  dailyContainer: {
    flex: 1,
  },
  dailyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    marginBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  shareButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: Spacing.md,
  },
  dailyContent: {
    flexDirection: "row",
    flex: 1,
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
  },
  timersSection: {
    flex: 2,
    paddingTop: Spacing.md,
    borderRightWidth: 1,
    borderRightColor: "#F1F5F9",
  },
  timerItem: {
    flexDirection: "column",
    marginBottom: Spacing.xl,
  },
  colorBar: {
    width: 4,
    height: 16,
    borderRadius: 2,
    marginRight: Spacing.md,
  },
  timerContent: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timetableSection: {
    flex: 3,
    paddingTop: Spacing.md,
  },
  taskCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  subjectDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.md,
  },
  weekGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  weekColumn: {
    flex: 1,
    alignItems: "center",
  },
  weekTask: {
    width: "100%",
    height: 20,
    borderRadius: 4,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xs,
  },
  dotRow: {
    flexDirection: "row",
    marginTop: Spacing.xs,
    gap: 2,
  },
  calendarDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  yearlyGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  yearlyMonth: {
    width: "30%",
    alignItems: "center",
  },
  yearlyBar: {
    width: "100%",
    borderRadius: 4,
    marginTop: Spacing.xs,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  logSection: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
  },
  hiddenShareView: {
    position: "absolute",
    left: -10000,
    top: -10000,
  },
});
