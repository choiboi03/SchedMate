import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import type { RootStackParamList } from "@/navigation/RootNavigator";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import {
  getSubjects,
  getTasks,
  saveTasks,
  getSubtasks,
  saveSubtasks,
  getUserProfile,
  getFixedSchedules,
} from "@/utils/storage";
import { distributeTask } from "@/utils/taskDistribution";
import { Task, Subject } from "@/types";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export default function AddTaskScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, "AddTaskModal">>();
  const insets = useSafeAreaInsets();

  const editTask = route.params?.editTask;
  const isEditMode = !!editTask;

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [amountType, setAmountType] = useState<"time" | "quantity">("time");
  const [amount, setAmount] = useState("");
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (isEditMode) {
      navigation.setOptions({
        headerRight: () => (
          <Pressable 
            onPress={handleDeleteTask} 
            style={{ marginRight: Spacing.md }}
            accessibilityLabel="Delete task"
          >
            <Feather name="trash-2" size={22} color={theme.error || "#FF3B30"} />
          </Pressable>
        ),
      });
    }
  }, [isEditMode, navigation, theme]);

  const loadData = async () => {
    const loadedSubjects = await getSubjects();
    setSubjects(loadedSubjects);
    
    if (editTask && loadedSubjects.length > 0) {
      setSelectedSubjectId(editTask.subjectId);
      setAmountType(editTask.amountType);
      if (editTask.amountType === "quantity" && editTask.totalAmount) {
        setAmount(String(editTask.totalAmount));
      } else {
        setAmount(String(editTask.totalMinutes));
      }
      setStartDate(new Date(editTask.startDate));
      setEndDate(new Date(editTask.endDate));
      setSelectedWeekdays(editTask.selectedWeekdays);
    } else if (loadedSubjects.length > 0 && !isEditMode) {
      setSelectedSubjectId(loadedSubjects[0].id);
    }
  };

  const handleDeleteTask = async () => {
    if (!editTask) return;

    Alert.alert(
      "과제 삭제",
      "이 과제와 모든 일정을 삭제하시겠습니까?",
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: async () => {
            try {
              const tasks = await getTasks();
              const updatedTasks = tasks.filter((t) => t.id !== editTask.id);
              await saveTasks(updatedTasks);

              const allSubtasks = await getSubtasks();
              const updatedSubtasks = allSubtasks.filter((s) => s.taskId !== editTask.id);
              await saveSubtasks(updatedSubtasks);

              navigation.goBack();
            } catch (error) {
              Alert.alert("오류", "과제 삭제 중 문제가 발생했습니다. 다시 시도해 주세요.");
            }
          },
        },
      ]
    );
  };

  const toggleWeekday = (day: number) => {
    if (selectedWeekdays.includes(day)) {
      setSelectedWeekdays(selectedWeekdays.filter((d) => d !== day));
    } else {
      setSelectedWeekdays([...selectedWeekdays, day].sort());
    }
  };

  const handleAddTask = async () => {
    if (!selectedSubjectId || !amount || selectedWeekdays.length === 0 || isSubmitting) {
      return;
    }

    const amountNum = parseInt(amount, 10);
    if (isNaN(amountNum) || amountNum <= 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const profile = await getUserProfile();
      if (!profile) {
        alert("프로필을 불러올 수 없습니다. 다시 시도해 주세요.");
        setIsSubmitting(false);
        return;
      }
      
      let totalMinutes = amountNum;
      if (amountType === "quantity") {
        totalMinutes = amountNum * profile.averageMinutesPerUnit;
      }

      const newTask: Task = {
        id: isEditMode && editTask ? editTask.id : `task-${Date.now()}`,
        subjectId: selectedSubjectId,
        totalMinutes,
        amountType,
        totalAmount: amountType === "quantity" ? amountNum : undefined,
        startDate: startDate.toISOString().split("T")[0],
        endDate: endDate.toISOString().split("T")[0],
        selectedWeekdays,
        createdAt: isEditMode && editTask ? editTask.createdAt : new Date().toISOString(),
      };

      const fixedSchedules = await getFixedSchedules();
      const allSubtasks = await getSubtasks();
      
      const existingSubtasks = isEditMode && editTask
        ? allSubtasks.filter((s) => s.taskId !== editTask.id)
        : allSubtasks;
      
      const newSubtasks = distributeTask(newTask, profile, fixedSchedules, existingSubtasks);

      if (newSubtasks.length === 0) {
        alert("선택한 기간에 가용 시간이 없습니다. 스케줄 또는 마감일을 조정해 주세요.");
        setIsSubmitting(false);
        return;
      }

      const totalAssigned = newSubtasks.reduce((sum, st) => sum + st.assignedMinutes, 0);
      const isPartial = totalAssigned < totalMinutes;

      if (isPartial) {
        const unassignedMinutes = totalMinutes - totalAssigned;
        const hours = Math.floor(unassignedMinutes / 60);
        const minutes = unassignedMinutes % 60;
        const timeStr = hours > 0 ? `${hours}시간 ${minutes}분` : `${minutes}분`;
        
        setIsSubmitting(false);
        
        Alert.alert(
          "부분 배정 알림",
          `가용 시간이 부족하여 ${timeStr}만큼 배정되지 않았습니다. 그래도 저장하시겠습니까?`,
          [
            {
              text: "취소",
              style: "cancel",
            },
            {
              text: "저장",
              onPress: async () => {
                try {
                  const tasks = await getTasks();
                  const updatedTasks = isEditMode && editTask
                    ? tasks.map((t) => (t.id === editTask.id ? newTask : t))
                    : [...tasks, newTask];
                  await saveTasks(updatedTasks);
                  await saveSubtasks([...existingSubtasks, ...newSubtasks]);
                  navigation.goBack();
                } catch (error) {
                  Alert.alert("오류", "과제 저장 중 문제가 발생했습니다. 다시 시도해 주세요.");
                }
              },
            },
          ]
        );
      } else {
        try {
          const tasks = await getTasks();
          const updatedTasks = isEditMode && editTask
            ? tasks.map((t) => (t.id === editTask.id ? newTask : t))
            : [...tasks, newTask];
          await saveTasks(updatedTasks);
          await saveSubtasks([...existingSubtasks, ...newSubtasks]);
          navigation.goBack();
        } catch (error) {
          Alert.alert("오류", "과제 저장 중 문제가 발생했습니다. 다시 시도해 주세요.");
        } finally {
          setIsSubmitting(false);
        }
      }
    } catch (error) {
      setIsSubmitting(false);
      Alert.alert("오류", "과제 처리 중 문제가 발생했습니다. 다시 시도해 주세요.");
    }
  };

  const canAdd =
    selectedSubjectId && amount && selectedWeekdays.length > 0 && parseInt(amount, 10) > 0 && !isSubmitting;

  return (
    <ThemedView style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
      >
        <View style={styles.section}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
            Subject
          </ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.subjectList}>
              {subjects.map((subject) => (
                <Pressable
                  key={subject.id}
                  style={[
                    styles.subjectChip,
                    {
                      backgroundColor:
                        selectedSubjectId === subject.id
                          ? subject.color
                          : theme.backgroundSecondary,
                    },
                  ]}
                  onPress={() => setSelectedSubjectId(subject.id)}
                >
                  <ThemedText
                    style={[
                      Typography.body,
                      {
                        color: selectedSubjectId === subject.id ? "#FFFFFF" : theme.text,
                      },
                    ]}
                  >
                    {subject.name}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={styles.section}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
            Amount Type
          </ThemedText>
          <View style={styles.toggleRow}>
            <Pressable
              style={[
                styles.toggleButton,
                {
                  backgroundColor:
                    amountType === "time" ? theme.primary : theme.backgroundSecondary,
                },
              ]}
              onPress={() => setAmountType("time")}
            >
              <ThemedText
                style={[
                  Typography.body,
                  { color: amountType === "time" ? "#FFFFFF" : theme.text },
                ]}
              >
                Time (minutes)
              </ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.toggleButton,
                {
                  backgroundColor:
                    amountType === "quantity" ? theme.primary : theme.backgroundSecondary,
                },
              ]}
              onPress={() => setAmountType("quantity")}
            >
              <ThemedText
                style={[
                  Typography.body,
                  { color: amountType === "quantity" ? "#FFFFFF" : theme.text },
                ]}
              >
                Quantity
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
            {amountType === "time" ? "Total Minutes" : "Total Problems/Pages"}
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder={amountType === "time" ? "e.g., 120" : "e.g., 50"}
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.section}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
            Start Date
          </ThemedText>
          {Platform.OS === "web" ? (
            <input
              type="date"
              value={startDate.toISOString().split("T")[0]}
              onChange={(e) => {
                const newDate = new Date(e.target.value);
                if (!isNaN(newDate.getTime())) {
                  setStartDate(newDate);
                }
              }}
              style={{
                height: Spacing.inputHeight,
                borderRadius: BorderRadius.sm,
                paddingLeft: Spacing.md,
                paddingRight: Spacing.md,
                fontSize: 16,
                border: 'none',
                outline: 'none',
                backgroundColor: theme.inputBackground,
                color: theme.text,
                width: '100%',
              }}
            />
          ) : (
            <>
              <Pressable
                style={[styles.dateButton, { backgroundColor: theme.inputBackground }]}
                onPress={() => setShowStartPicker(true)}
              >
                <ThemedText style={[Typography.body, { color: theme.text }]}>
                  {startDate.toLocaleDateString()}
                </ThemedText>
              </Pressable>
              {showStartPicker && (
                <DateTimePicker
                  value={startDate}
                  mode="date"
                  display="default"
                  onChange={(event: any, date?: Date) => {
                    setShowStartPicker(Platform.OS === "ios");
                    if (date) setStartDate(date);
                  }}
                />
              )}
            </>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
            End Date
          </ThemedText>
          {Platform.OS === "web" ? (
            <input
              type="date"
              value={endDate.toISOString().split("T")[0]}
              onChange={(e) => {
                const newDate = new Date(e.target.value);
                if (!isNaN(newDate.getTime())) {
                  setEndDate(newDate);
                }
              }}
              style={{
                height: Spacing.inputHeight,
                borderRadius: BorderRadius.sm,
                paddingLeft: Spacing.md,
                paddingRight: Spacing.md,
                fontSize: 16,
                border: 'none',
                outline: 'none',
                backgroundColor: theme.inputBackground,
                color: theme.text,
                width: '100%',
              }}
            />
          ) : (
            <>
              <Pressable
                style={[styles.dateButton, { backgroundColor: theme.inputBackground }]}
                onPress={() => setShowEndPicker(true)}
              >
                <ThemedText style={[Typography.body, { color: theme.text }]}>
                  {endDate.toLocaleDateString()}
                </ThemedText>
              </Pressable>
              {showEndPicker && (
                <DateTimePicker
                  value={endDate}
                  mode="date"
                  display="default"
                  onChange={(event: any, date?: Date) => {
                    setShowEndPicker(Platform.OS === "ios");
                    if (date) setEndDate(date);
                  }}
                />
              )}
            </>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
            Study Days
          </ThemedText>
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((day, index) => (
              <Pressable
                key={index}
                style={[
                  styles.weekdayChip,
                  {
                    backgroundColor: selectedWeekdays.includes(index)
                      ? theme.primary
                      : theme.backgroundSecondary,
                  },
                ]}
                onPress={() => toggleWeekday(index)}
              >
                <ThemedText
                  style={[
                    Typography.body,
                    {
                      color: selectedWeekdays.includes(index) ? "#FFFFFF" : theme.text,
                    },
                  ]}
                >
                  {day}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        <Button
          onPress={handleAddTask}
          disabled={!canAdd}
          style={styles.addButton}
        >
          {isEditMode ? "Save Changes" : "Add Task"}
        </Button>
        <Pressable style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <ThemedText style={[Typography.body, { color: theme.textSecondary }]}>Cancel</ThemedText>
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  subjectList: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  subjectChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  toggleRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  toggleButton: {
    flex: 1,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
  },
  dateButton: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    justifyContent: "center",
  },
  weekdayRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  weekdayChip: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    justifyContent: "center",
    alignItems: "center",
  },
  addButton: {
    marginTop: Spacing.xl,
  },
  cancelButton: {
    height: Spacing.buttonHeight,
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.md,
  },
});
