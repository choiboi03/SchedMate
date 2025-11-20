import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Modal,
  Image,
  ScrollView,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import {
  getUserProfile,
  saveUserProfile,
  getSubjects,
  saveSubjects,
  getFixedSchedules,
  saveFixedSchedules,
} from "@/utils/storage";
import { Subject, FixedSchedule, AVATAR_PRESETS, SUBJECT_COLORS } from "@/types";

export default function SettingsScreen() {
  const { theme } = useTheme();
  const [userName, setUserName] = useState("Student");
  const [userAvatar, setUserAvatar] = useState("book");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedules, setSchedules] = useState<FixedSchedule[]>([]);

  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [subjectModalVisible, setSubjectModalVisible] = useState(false);
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false);

  const [editName, setEditName] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [selectedColor, setSelectedColor] = useState(SUBJECT_COLORS[0]);

  const loadData = async () => {
    const profile = await getUserProfile();
    setUserName(profile.name);
    setUserAvatar(profile.avatar);

    const loadedSubjects = await getSubjects();
    setSubjects(loadedSubjects);

    const loadedSchedules = await getFixedSchedules();
    setSchedules(loadedSchedules);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleSaveName = async () => {
    if (!editName.trim()) return;

    const profile = await getUserProfile();
    await saveUserProfile({ ...profile, name: editName.trim() });
    setUserName(editName.trim());
    setNameModalVisible(false);
  };

  const handleSelectAvatar = async (avatarId: string) => {
    const profile = await getUserProfile();
    await saveUserProfile({ ...profile, avatar: avatarId });
    setUserAvatar(avatarId);
    setAvatarModalVisible(false);
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim()) return;

    const newSubject: Subject = {
      id: `subject-${Date.now()}`,
      name: newSubjectName.trim(),
      color: selectedColor,
    };

    const updatedSubjects = [...subjects, newSubject];
    await saveSubjects(updatedSubjects);
    setSubjects(updatedSubjects);
    setNewSubjectName("");
    setSelectedColor(SUBJECT_COLORS[0]);
    setSubjectModalVisible(false);
  };

  const handleDeleteSubject = async (subjectId: string) => {
    const updatedSubjects = subjects.filter((s) => s.id !== subjectId);
    await saveSubjects(updatedSubjects);
    setSubjects(updatedSubjects);
  };

  const selectedAvatarPreset = AVATAR_PRESETS.find((a) => a.id === userAvatar);

  return (
    <>
      <ScreenScrollView>
        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.md }]}>
            PROFILE
          </ThemedText>

          <View style={styles.profileRow}>
            <Pressable onPress={() => setAvatarModalVisible(true)}>
              <Image
                source={selectedAvatarPreset?.image}
                style={styles.avatar}
                resizeMode="contain"
              />
            </Pressable>
            <View style={styles.profileInfo}>
              <ThemedText style={[Typography.title, { color: theme.text }]}>
                {userName}
              </ThemedText>
              <Pressable
                onPress={() => {
                  setEditName(userName);
                  setNameModalVisible(true);
                }}
              >
                <ThemedText style={[Typography.caption, { color: theme.primary }]}>
                  Edit Name
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.sectionHeader}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              SUBJECTS
            </ThemedText>
            <Pressable onPress={() => setSubjectModalVisible(true)}>
              <Feather name="plus" size={20} color={theme.primary} />
            </Pressable>
          </View>

          {subjects.map((subject) => (
            <View key={subject.id} style={styles.listRow}>
              <View style={styles.subjectInfo}>
                <View style={[styles.colorBox, { backgroundColor: subject.color }]} />
                <ThemedText style={[Typography.body, { color: theme.text }]}>
                  {subject.name}
                </ThemedText>
              </View>
              <Pressable onPress={() => handleDeleteSubject(subject.id)}>
                <Feather name="trash-2" size={18} color={theme.error} />
              </Pressable>
            </View>
          ))}
        </View>

        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.sectionHeader}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              FIXED SCHEDULE
            </ThemedText>
            <Pressable onPress={() => setScheduleModalVisible(true)}>
              <Feather name="plus" size={20} color={theme.primary} />
            </Pressable>
          </View>

          {schedules.length === 0 ? (
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              No fixed schedule set
            </ThemedText>
          ) : (
            schedules.map((schedule) => (
              <View key={schedule.id} style={styles.listRow}>
                <View>
                  <ThemedText style={[Typography.body, { color: theme.text }]}>
                    {schedule.label}
                  </ThemedText>
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                    {schedule.startTime} - {schedule.endTime}
                  </ThemedText>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.md }]}>
            NOTIFICATIONS
          </ThemedText>
          <View style={styles.listRow}>
            <ThemedText style={[Typography.body, { color: theme.text }]}>
              Daily Reminders
            </ThemedText>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              Coming Soon
            </ThemedText>
          </View>
        </View>
      </ScreenScrollView>

      <Modal
        visible={avatarModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAvatarModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
              Select Avatar
            </ThemedText>

            <View style={styles.avatarGrid}>
              {AVATAR_PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  style={[
                    styles.avatarOption,
                    userAvatar === preset.id && {
                      borderColor: theme.primary,
                      borderWidth: 3,
                    },
                  ]}
                  onPress={() => handleSelectAvatar(preset.id)}
                >
                  <Image source={preset.image} style={styles.avatarImage} resizeMode="contain" />
                  <ThemedText style={[Typography.caption, { color: theme.text, marginTop: Spacing.xs }]}>
                    {preset.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <Button onPress={() => setAvatarModalVisible(false)}>Done</Button>
          </ThemedView>
        </View>
      </Modal>

      <Modal
        visible={nameModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setNameModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
              Edit Name
            </ThemedText>

            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your name"
              placeholderTextColor={theme.textSecondary}
            />

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => setNameModalVisible(false)}
              >
                <ThemedText style={[Typography.body, { color: theme.text }]}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleSaveName}
              >
                <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>Save</ThemedText>
              </Pressable>
            </View>
          </ThemedView>
        </View>
      </Modal>

      <Modal
        visible={subjectModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSubjectModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
              Add Subject
            </ThemedText>

            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
              Subject Name
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={newSubjectName}
              onChangeText={setNewSubjectName}
              placeholder="e.g., Physics"
              placeholderTextColor={theme.textSecondary}
            />

            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
              Color
            </ThemedText>
            <View style={styles.colorGrid}>
              {SUBJECT_COLORS.map((color) => (
                <Pressable
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    selectedColor === color && { borderColor: theme.text, borderWidth: 3 },
                  ]}
                  onPress={() => setSelectedColor(color)}
                />
              ))}
            </View>

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => {
                  setSubjectModalVisible(false);
                  setNewSubjectName("");
                }}
              >
                <ThemedText style={[Typography.body, { color: theme.text }]}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleAddSubject}
              >
                <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>Add</ThemedText>
              </Pressable>
            </View>
          </ThemedView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.md,
  },
  profileInfo: {
    marginLeft: Spacing.lg,
    flex: 1,
  },
  listRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  subjectInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  colorBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    marginRight: Spacing.md,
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
    minHeight: 300,
  },
  avatarGrid: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  avatarOption: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: "transparent",
  },
  avatarImage: {
    width: 60,
    height: 60,
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
    fontSize: 16,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: "transparent",
  },
  modalButtons: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  modalButton: {
    flex: 1,
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
});
