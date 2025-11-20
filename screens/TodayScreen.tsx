import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Image,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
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
} from "@/utils/storage";
import { getTodaysSubtasks } from "@/utils/taskDistribution";
import { DailySubtask, Subject, CompletionRecord } from "@/types";
import { getGreeting, formatTime } from "@/utils/dateUtils";
import { updateAverageMinutesPerUnit } from "@/utils/taskDistribution";

export default function TodayScreen() {
  const { theme } = useTheme();
  const [subtasks, setSubtasks] = useState<DailySubtask[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [userName, setUserName] = useState("Student");
  const [completionModalVisible, setCompletionModalVisible] = useState(false);
  const [selectedSubtask, setSelectedSubtask] = useState<DailySubtask | null>(null);
  const [timeSpent, setTimeSpent] = useState("");
  const [amountDone, setAmountDone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const allSubtasks = await getSubtasks();
    const todaySubtasks = getTodaysSubtasks(allSubtasks);
    setSubtasks(todaySubtasks);

    const loadedSubjects = await getSubjects();
    setSubjects(loadedSubjects);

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
    setTimeSpent("");
    setAmountDone("");
    setNotes("");
    setCompletionModalVisible(true);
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

  const handleSaveCompletion = async () => {
    if (!selectedSubtask) return;

    const timeSpentNum = parseInt(timeSpent, 10) || 0;
    const amountDoneNum = parseInt(amountDone, 10) || 0;

    const allSubtasks = await getSubtasks();
    const updatedSubtasks = allSubtasks.map((s) =>
      s.id === selectedSubtask.id
        ? {
            ...s,
            completedMinutes: timeSpentNum,
            isCompleted: true,
            completionNotes: notes,
            actualAmount: amountDoneNum,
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
                  <View style={styles.completedBadge}>
                    <Feather name="check-circle" size={16} color={theme.success} />
                    <ThemedText style={[Typography.caption, { color: theme.success, marginLeft: Spacing.xs }]}>
                      Completed
                    </ThemedText>
                  </View>
                ) : (
                  <Button
                    onPress={() => handleCompletePress(subtask)}
                    style={styles.completeButton}
                  >
                    Complete
                  </Button>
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
            <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
              Log Completion
            </ThemedText>

            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
              Time Spent (minutes)
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={timeSpent}
              onChangeText={setTimeSpent}
              keyboardType="numeric"
              placeholder="e.g., 45"
              placeholderTextColor={theme.textSecondary}
            />

            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
              Amount Done
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={amountDone}
              onChangeText={setAmountDone}
              keyboardType="numeric"
              placeholder="e.g., 10"
              placeholderTextColor={theme.textSecondary}
            />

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
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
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
});
