import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Image,
  Modal,
  TextInput,
  Alert,
  Platform,
  ScrollView,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import type { RootStackParamList } from "@/navigation/RootNavigator";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import {
  getSubtasks,
  saveSubtasks,
  getSubjects,
  getUserProfile,
  saveUserProfile,
  getCompletionRecords,
  saveCompletionRecords,
  getTasks,
} from "@/utils/storage";
import { getTodaysSubtasks, recalculateAverageMinutesPerUnit } from "@/utils/taskDistribution";
import { DailySubtask, Subject, CompletionRecord, Task } from "@/types";
import { getGreeting, formatTime } from "@/utils/dateUtils";
import { updateAverageMinutesPerUnit } from "@/utils/taskDistribution";

export default function TodayScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [subtasks, setSubtasks] = useState<DailySubtask[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [userName, setUserName] = useState("Student");
  const [completionModalVisible, setCompletionModalVisible] = useState(false);
  const [selectedSubtask, setSelectedSubtask] = useState<DailySubtask | null>(null);
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [amountDone, setAmountDone] = useState(0);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const allSubtasks = await getSubtasks();
    const todaySubtasks = getTodaysSubtasks(allSubtasks);
    setSubtasks(todaySubtasks);

    const loadedSubjects = await getSubjects();
    setSubjects(loadedSubjects);

    const loadedTasks = await getTasks();
    setTasks(loadedTasks);

    const profile = await getUserProfile();
    setUserName(profile.name);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const getSubjectById = (id: string) => {
    return subjects.find((s) => s.id === id);
  };

  const handleCompletePress = (subtask: DailySubtask) => {
    setSelectedSubtask(subtask);
    const now = new Date();
    setStartTime(now);
    setEndTime(new Date(now.getTime() + subtask.assignedMinutes * 60000));
    
    const task = tasks.find((t) => t.id === subtask.taskId);
    if (task?.amountType === "quantity" && subtask.assignedAmount) {
      setAmountDone(subtask.assignedAmount);
    } else {
      setAmountDone(100);
    }
    
    setNotes("");
    setCompletionModalVisible(true);
  };

  const handleEditPress = (subtask: DailySubtask) => {
    const task = tasks.find((t) => t.id === subtask.taskId);
    if (task) {
      navigation.navigate("AddTaskModal", { editTask: task });
    }
  };

  const handleUploadPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Please grant photo library access to upload planner photos."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images" as any,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      Alert.alert(
        "OCR Feature",
        "OCR extraction is a placeholder feature. In a production app, this would extract time, amount, and notes from your planner photo."
      );
    }
  };

  const selectedTask = selectedSubtask ? tasks.find((t) => t.id === selectedSubtask.taskId) : null;
  const isQuantityTask = selectedTask?.amountType === "quantity";
  const maxAmountValue = isQuantityTask && selectedSubtask ? (selectedSubtask.assignedAmount || 0) : 100;
  const amountLabel = isQuantityTask ? "Amount Done (problems/pages)" : "Amount Done (%)";

  const performUndoCompletion = async (subtask: DailySubtask) => {
    try {
      const allSubtasks = await getSubtasks();
      const updatedSubtasks = allSubtasks.map((s) =>
        s.id === subtask.id
          ? {
              ...s,
              completedMinutes: 0,
              isCompleted: false,
              completionNotes: undefined,
              actualAmount: undefined,
              actualStartTime: undefined,
              actualEndTime: undefined,
            }
          : s
      );

      await saveSubtasks(updatedSubtasks);

      const records = await getCompletionRecords();
      const updatedRecords = records.filter((r) => r.subtaskId !== subtask.id);
      await saveCompletionRecords(updatedRecords);

      const deletedRecord = records.find((r) => r.subtaskId === subtask.id);
      if (deletedRecord) {
        const profile = await getUserProfile();
        const subjectHistory = profile.completionHistory[subtask.subjectId] || {
          totalTime: 0,
          totalAmount: 0,
        };

        const recalculatedAverage = recalculateAverageMinutesPerUnit(updatedRecords);

        const updatedProfile = {
          ...profile,
          averageMinutesPerUnit: recalculatedAverage,
          completionHistory: {
            ...profile.completionHistory,
            [subtask.subjectId]: {
              totalTime: Math.max(0, subjectHistory.totalTime - deletedRecord.timeSpent),
              totalAmount: Math.max(0, subjectHistory.totalAmount - deletedRecord.amountDone),
            },
          },
        };

        await saveUserProfile(updatedProfile);
      }

      await loadData();
    } catch (error) {
      console.error("Error undoing completion:", error);
      Alert.alert("Error", "Failed to undo completion. Please try again.");
    }
  };

  const handleUndoCompletion = (subtask: DailySubtask) => {
    Alert.alert(
      "Undo Completion",
      "Are you sure you want to mark this task as incomplete? This will remove the completion record.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Undo",
          style: "destructive",
          onPress: () => {
            performUndoCompletion(subtask);
          },
        },
      ]
    );
  };

  const handleSaveCompletion = async () => {
    if (!selectedSubtask) return;

    if (endTime <= startTime) {
      Alert.alert("Invalid Time", "End time must be after start time.");
      return;
    }

    const timeSpentNum = Math.round((endTime.getTime() - startTime.getTime()) / 60000);
    const actualStartTime = `${String(startTime.getHours()).padStart(2, "0")}:${String(startTime.getMinutes()).padStart(2, "0")}`;
    const actualEndTime = `${String(endTime.getHours()).padStart(2, "0")}:${String(endTime.getMinutes()).padStart(2, "0")}`;

    let amountDoneNum = 0;
    
    if (isQuantityTask) {
      amountDoneNum = Math.round(amountDone);
    } else {
      const percentComplete = amountDone / 100;
      amountDoneNum = Math.round((selectedSubtask.assignedMinutes * percentComplete) / (selectedTask?.totalMinutes || 1) * (selectedTask?.totalAmount || 1));
    }

    const allSubtasks = await getSubtasks();
    const updatedSubtasks = allSubtasks.map((s) =>
      s.id === selectedSubtask.id
        ? {
            ...s,
            completedMinutes: timeSpentNum,
            isCompleted: true,
            completionNotes: notes,
            actualAmount: amountDoneNum,
            actualStartTime,
            actualEndTime,
          }
        : s
    );

    await saveSubtasks(updatedSubtasks);

    const completionRecord: CompletionRecord = {
      id: `${selectedSubtask.id}-${Date.now()}`,
      subtaskId: selectedSubtask.id,
      subjectId: selectedSubtask.subjectId,
      date: selectedSubtask.date,
      timeSpent: timeSpentNum,
      startTime: actualStartTime,
      endTime: actualEndTime,
      amountDone: amountDoneNum,
      notes,
      createdAt: new Date().toISOString(),
    };

    const records = await getCompletionRecords();
    await saveCompletionRecords([...records, completionRecord]);

    const profile = await getUserProfile();
    const subjectHistory = profile.completionHistory[selectedSubtask.subjectId] || {
      totalTime: 0,
      totalAmount: 0,
    };

    const completionsForSubject = records.filter(
      (r) => r.subjectId === selectedSubtask.subjectId
    ).length;

    const newAverage = updateAverageMinutesPerUnit(
      profile.averageMinutesPerUnit,
      completionsForSubject,
      timeSpentNum,
      amountDoneNum
    );

    const updatedProfile = {
      ...profile,
      averageMinutesPerUnit: newAverage,
      completionHistory: {
        ...profile.completionHistory,
        [selectedSubtask.subjectId]: {
          totalTime: subjectHistory.totalTime + timeSpentNum,
          totalAmount: subjectHistory.totalAmount + amountDoneNum,
        },
      },
    };

    await saveUserProfile(updatedProfile);

    setCompletionModalVisible(false);
    loadData();
  };

  const todaySubtasks = subtasks;
  const completedCount = todaySubtasks.filter((s) => s.isCompleted).length;
  const totalMinutes = todaySubtasks.reduce((sum, s) => s.assignedMinutes, 0);

  return (
    <>
      <ScreenScrollView>
        <View style={styles.greetingCard}>
          <ThemedText style={[Typography.largeTitle, { color: theme.text }]}>
            {getGreeting()}, {userName}
          </ThemedText>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginTop: Spacing.xs }]}>
            {todaySubtasks.length === 0
              ? "No tasks scheduled for today"
              : `${completedCount} of ${todaySubtasks.length} tasks completed • ${formatTime(totalMinutes)} total`}
          </ThemedText>
        </View>

        {todaySubtasks.length === 0 ? (
          <View style={styles.emptyState}>
            <Image
              source={require("@/assets/illustrations/empty-state.png")}
              style={styles.emptyImage}
              resizeMode="contain"
            />
            <ThemedText style={[Typography.title, { color: theme.text, marginTop: Spacing.xl }]}>
              No tasks for today
            </ThemedText>
            <ThemedText
              style={[
                Typography.body,
                { color: theme.textSecondary, marginTop: Spacing.sm, textAlign: "center" },
              ]}
            >
              Add a new task to get started with your study planning
            </ThemedText>
          </View>
        ) : (
          todaySubtasks.map((subtask) => {
            const subject = getSubjectById(subtask.subjectId);
            const progress = subtask.isCompleted
              ? 100
              : (subtask.completedMinutes / subtask.assignedMinutes) * 100;

            return (
              <Pressable
                key={subtask.id}
                style={({ pressed }) => [
                  styles.taskCard,
                  { backgroundColor: subject?.color + "33" },
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => !subtask.isCompleted && handleCompletePress(subtask)}
                disabled={subtask.isCompleted}
              >
                <View style={styles.taskHeader}>
                  <View
                    style={[
                      styles.subjectBadge,
                      { backgroundColor: subject?.color || theme.primary },
                    ]}
                  >
                    <ThemedText style={[Typography.small, { color: "#FFFFFF" }]}>
                      {subject?.name || "Unknown"}
                    </ThemedText>
                  </View>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {formatTime(subtask.assignedMinutes)}
                  </ThemedText>
                </View>

                <View style={[styles.progressBar, { backgroundColor: theme.progressBackground }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${progress}%`,
                        backgroundColor: subject?.color || theme.primary,
                      },
                    ]}
                  />
                </View>

                {subtask.isCompleted ? (
                  <View style={styles.buttonRow}>
                    <View style={[styles.completedBadge, { flex: 1 }]}>
                      <Feather name="check-circle" size={16} color={theme.success} />
                      <ThemedText style={[Typography.caption, { color: theme.success, marginLeft: Spacing.xs }]}>
                        Completed
                      </ThemedText>
                    </View>
                    <Pressable
                      style={[styles.undoButton, { backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.textSecondary }]}
                      onPress={() => handleUndoCompletion(subtask)}
                      accessibilityLabel="Undo completion"
                    >
                      <Feather name="rotate-ccw" size={16} color={theme.textSecondary} />
                      <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginLeft: Spacing.xs }]}>
                        Undo
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.buttonRow}>
                    <Pressable
                      style={[styles.splitButton, styles.completeButtonLeft, { backgroundColor: theme.primary }]}
                      onPress={() => handleCompletePress(subtask)}
                      accessibilityLabel="Complete task"
                    >
                      <ThemedText style={[Typography.body, { color: "#FFFFFF", fontWeight: "600" }]}>
                        Complete
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      style={[styles.splitButton, styles.editButtonRight, { backgroundColor: theme.backgroundSecondary, borderWidth: 1, borderColor: theme.primary }]}
                      onPress={() => handleEditPress(subtask)}
                      accessibilityLabel="Edit task"
                    >
                      <Feather name="edit-2" size={18} color={theme.primary} />
                    </Pressable>
                  </View>
                )}
              </Pressable>
            );
          })
        )}
      </ScreenScrollView>

      <Pressable style={[styles.fab, { backgroundColor: theme.primary }]} onPress={handleUploadPhoto}>
        <Feather name="camera" size={24} color="#FFFFFF" />
      </Pressable>

      <Modal
        visible={completionModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCompletionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
                Log Completion
              </ThemedText>

              <View style={{ flexDirection: "row", gap: Spacing.md, marginBottom: Spacing.lg }}>
                <View style={{ flex: 1 }}>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                    Start Time
                  </ThemedText>
                  {Platform.OS === "web" ? (
                    <input
                      type="time"
                      value={`${String(startTime.getHours()).padStart(2, "0")}:${String(startTime.getMinutes()).padStart(2, "0")}`}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(":").map(Number);
                        const newDate = new Date(startTime);
                        newDate.setHours(hours, minutes);
                        setStartTime(newDate);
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
                        style={[styles.input, { backgroundColor: theme.inputBackground, justifyContent: "center", marginBottom: 0 }]}
                        onPress={() => setShowStartPicker(true)}
                      >
                        <ThemedText style={[Typography.body, { color: theme.text }]}>
                          {`${String(startTime.getHours()).padStart(2, "0")}:${String(startTime.getMinutes()).padStart(2, "0")}`}
                        </ThemedText>
                      </Pressable>
                      {showStartPicker && (
                        <DateTimePicker
                          value={startTime}
                          mode="time"
                          display="default"
                          onChange={(event: any, date?: Date) => {
                            setShowStartPicker(Platform.OS === "ios");
                            if (date) setStartTime(date);
                          }}
                        />
                      )}
                    </>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                    End Time
                  </ThemedText>
                  {Platform.OS === "web" ? (
                    <input
                      type="time"
                      value={`${String(endTime.getHours()).padStart(2, "0")}:${String(endTime.getMinutes()).padStart(2, "0")}`}
                      onChange={(e) => {
                        const [hours, minutes] = e.target.value.split(":").map(Number);
                        const newDate = new Date(endTime);
                        newDate.setHours(hours, minutes);
                        setEndTime(newDate);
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
                        style={[styles.input, { backgroundColor: theme.inputBackground, justifyContent: "center", marginBottom: 0 }]}
                        onPress={() => setShowEndPicker(true)}
                      >
                        <ThemedText style={[Typography.body, { color: theme.text }]}>
                          {`${String(endTime.getHours()).padStart(2, "0")}:${String(endTime.getMinutes()).padStart(2, "0")}`}
                        </ThemedText>
                      </Pressable>
                      {showEndPicker && (
                        <DateTimePicker
                          value={endTime}
                          mode="time"
                          display="default"
                          onChange={(event: any, date?: Date) => {
                            setShowEndPicker(Platform.OS === "ios");
                            if (date) setEndTime(date);
                          }}
                        />
                      )}
                    </>
                  )}
                </View>
              </View>

              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                {amountLabel}: {Math.round(amountDone)}{isQuantityTask ? "" : "%"}
              </ThemedText>
              {Platform.OS === "web" ? (
                <input
                  type="range"
                  min="0"
                  max={maxAmountValue}
                  value={amountDone}
                  onChange={(e) => setAmountDone(Number(e.target.value))}
                  style={{
                    width: '100%',
                    marginBottom: Spacing.lg,
                  }}
                />
              ) : (
                <View style={styles.sliderContainer}>
                  <Pressable
                    style={[styles.sliderButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => setAmountDone(Math.max(0, amountDone - 1))}
                  >
                    <Feather name="minus" size={16} color={theme.text} />
                  </Pressable>
                  <View style={{ flex: 1, marginHorizontal: Spacing.md }}>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text, textAlign: "center", marginBottom: 0 }]}
                      value={String(Math.round(amountDone))}
                      onChangeText={(text) => {
                        const num = Number(text);
                        if (!isNaN(num) && num >= 0 && num <= maxAmountValue) {
                          setAmountDone(num);
                        }
                      }}
                      keyboardType="numeric"
                    />
                  </View>
                  <Pressable
                    style={[styles.sliderButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => setAmountDone(Math.min(maxAmountValue, amountDone + 1))}
                  >
                    <Feather name="plus" size={16} color={theme.text} />
                  </Pressable>
                </View>
              )}

              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                Notes (Optional)
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  styles.notesInput,
                  { backgroundColor: theme.inputBackground, color: theme.text },
                ]}
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="Any reflections or notes..."
                placeholderTextColor={theme.textSecondary}
              />

              <View style={styles.modalButtons}>
                <Pressable
                  style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                  onPress={() => setCompletionModalVisible(false)}
                >
                  <ThemedText style={[Typography.body, { color: theme.text }]}>Cancel</ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.modalButton, { backgroundColor: theme.primary }]}
                  onPress={handleSaveCompletion}
                >
                  <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>Save</ThemedText>
                </Pressable>
              </View>
            </ScrollView>
          </ThemedView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  greetingCard: {
    marginBottom: Spacing.xl,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
  emptyImage: {
    width: 200,
    height: 150,
  },
  taskCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  taskHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  subjectBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
  },
  completeButton: {
    marginTop: Spacing.sm,
  },
  buttonRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  splitButton: {
    height: Spacing.buttonHeight,
    justifyContent: "center",
    alignItems: "center",
  },
  completeButtonLeft: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.sm,
    borderBottomLeftRadius: BorderRadius.sm,
    borderTopRightRadius: BorderRadius.sm,
    borderBottomRightRadius: BorderRadius.sm,
  },
  editButtonRight: {
    width: 56,
    borderTopLeftRadius: BorderRadius.sm,
    borderBottomLeftRadius: BorderRadius.sm,
    borderTopRightRadius: BorderRadius.sm,
    borderBottomRightRadius: BorderRadius.sm,
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  undoButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
    bottom: 90,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    padding: Spacing.xl,
    minHeight: 400,
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
    fontSize: 16,
  },
  notesInput: {
    height: 80,
    paddingTop: Spacing.md,
    textAlignVertical: "top",
  },
  modalButtons: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  modalButton: {
    flex: 1,
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  sliderContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  sliderButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
});
