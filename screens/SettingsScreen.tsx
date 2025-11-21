import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Modal,
  Image,
  ScrollView,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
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
import { Subject, FixedSchedule, AVATAR_PRESETS, SUBJECT_COLORS, WeeklySleepSchedule } from "@/types";

export default function SettingsScreen() {
  const { theme } = useTheme();
  const [userName, setUserName] = useState("Student");
  const [userAvatar, setUserAvatar] = useState("book");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedules, setSchedules] = useState<FixedSchedule[]>([]);
  const [sleepSchedule, setSleepSchedule] = useState<WeeklySleepSchedule>({
    sunday: { wakeUp: "09:00", sleep: "22:00" },
    monday: { wakeUp: "07:00", sleep: "23:00" },
    tuesday: { wakeUp: "07:00", sleep: "23:00" },
    wednesday: { wakeUp: "07:00", sleep: "23:00" },
    thursday: { wakeUp: "07:00", sleep: "23:00" },
    friday: { wakeUp: "07:00", sleep: "23:00" },
    saturday: { wakeUp: "09:00", sleep: "22:00" },
  });

  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [subjectModalVisible, setSubjectModalVisible] = useState(false);
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false);
  const [sleepScheduleModalVisible, setSleepScheduleModalVisible] = useState(false);

  const [editName, setEditName] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [selectedColor, setSelectedColor] = useState(SUBJECT_COLORS[0]);
  const [scheduleLabel, setScheduleLabel] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");

  const loadData = async () => {
    const profile = await getUserProfile();
    setUserName(profile.name);
    setUserAvatar(profile.avatar);
    setSleepSchedule(profile.weeklySleepSchedule);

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
    if (!editName.trim()) {
      Alert.alert("Validation Error", "Please enter a name.");
      return;
    }

    try {
      const profile = await getUserProfile();
      await saveUserProfile({ ...profile, name: editName.trim() });
      setUserName(editName.trim());
      setNameModalVisible(false);
    } catch (error) {
      Alert.alert("Save Error", "Failed to save your name. Please try again.");
      console.error("Error saving name:", error);
    }
  };

  const handleSelectAvatar = async (avatarId: string) => {
    try {
      const profile = await getUserProfile();
      await saveUserProfile({ ...profile, avatar: avatarId });
      setUserAvatar(avatarId);
      setAvatarModalVisible(false);
    } catch (error) {
      Alert.alert("Save Error", "Failed to save your avatar. Please try again.");
      console.error("Error saving avatar:", error);
    }
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim()) {
      Alert.alert("Validation Error", "Please enter a subject name.");
      return;
    }

    const hasDuplicate = subjects.some(
      (s) => s.name.toLowerCase() === newSubjectName.trim().toLowerCase()
    );

    if (hasDuplicate) {
      Alert.alert("Duplicate Subject", "This subject already exists.");
      return;
    }

    const newSubject: Subject = {
      id: `subject-${Date.now()}`,
      name: newSubjectName.trim(),
      color: selectedColor,
    };

    const updatedSubjects = [...subjects, newSubject];
    
    try {
      await saveSubjects(updatedSubjects);
      setSubjects(updatedSubjects);
      setNewSubjectName("");
      setSelectedColor(SUBJECT_COLORS[0]);
      setSubjectModalVisible(false);
    } catch (error) {
      Alert.alert("Save Error", "Failed to add the subject. Please try again.");
      console.error("Error adding subject:", error);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    try {
      const updatedSubjects = subjects.filter((s) => s.id !== subjectId);
      await saveSubjects(updatedSubjects);
      setSubjects(updatedSubjects);
    } catch (error) {
      Alert.alert("Delete Error", "Failed to delete the subject. Please try again.");
      console.error("Error deleting subject:", error);
    }
  };

  const validateTimeFormat = (time: string): boolean => {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  };

  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const handleAddSchedule = async () => {
    if (!scheduleLabel.trim()) {
      Alert.alert("Validation Error", "Please enter a label for the schedule.");
      return;
    }

    if (selectedDays.length === 0) {
      Alert.alert("Validation Error", "Please select at least one day.");
      return;
    }

    if (!validateTimeFormat(startTime)) {
      Alert.alert("Invalid Time", "Start time must be in HH:MM format (e.g., 09:00).");
      return;
    }

    if (!validateTimeFormat(endTime)) {
      Alert.alert("Invalid Time", "End time must be in HH:MM format (e.g., 17:00).");
      return;
    }

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (endMinutes <= startMinutes) {
      Alert.alert("Invalid Time Range", "End time must be after start time.");
      return;
    }

    const newSchedules: FixedSchedule[] = selectedDays.map((day) => ({
      id: `schedule-${Date.now()}-${day}`,
      dayOfWeek: day,
      startTime,
      endTime,
      label: scheduleLabel.trim(),
    }));

    const duplicates = newSchedules.filter((newSched) =>
      schedules.some(
        (s) =>
          s.dayOfWeek === newSched.dayOfWeek &&
          s.startTime === newSched.startTime &&
          s.endTime === newSched.endTime
      )
    );

    if (duplicates.length > 0) {
      Alert.alert("Duplicate Schedule", "Some of these schedules already exist and will be skipped.");
    }

    const uniqueSchedules = newSchedules.filter(
      (newSched) =>
        !schedules.some(
          (s) =>
            s.dayOfWeek === newSched.dayOfWeek &&
            s.startTime === newSched.startTime &&
            s.endTime === newSched.endTime
        )
    );

    if (uniqueSchedules.length === 0) {
      return;
    }

    const updatedSchedules = [...schedules, ...uniqueSchedules];
    
    try {
      await saveFixedSchedules(updatedSchedules);
      setSchedules(updatedSchedules);
      setScheduleLabel("");
      setSelectedDays([]);
      setStartTime("09:00");
      setEndTime("17:00");
      setScheduleModalVisible(false);
    } catch (error) {
      Alert.alert("Save Error", "Failed to save the schedule. Please try again.");
      console.error("Error saving schedule:", error);
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    try {
      const updatedSchedules = schedules.filter((s) => s.id !== scheduleId);
      await saveFixedSchedules(updatedSchedules);
      setSchedules(updatedSchedules);
    } catch (error) {
      Alert.alert("Delete Error", "Failed to delete the schedule. Please try again.");
      console.error("Error deleting schedule:", error);
    }
  };

  const handleSaveSleepSchedule = async () => {
    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
    
    for (const day of days) {
      const { wakeUp, sleep } = sleepSchedule[day];
      
      if (!validateTimeFormat(wakeUp)) {
        Alert.alert("Invalid Time", `${day}: Wake up time must be in HH:MM format (e.g., 07:00).`);
        return;
      }
      
      if (!validateTimeFormat(sleep)) {
        Alert.alert("Invalid Time", `${day}: Sleep time must be in HH:MM format (e.g., 23:00).`);
        return;
      }
      
      const wakeMinutes = timeToMinutes(wakeUp);
      const sleepMinutes = timeToMinutes(sleep);
      
      if (sleepMinutes <= wakeMinutes) {
        Alert.alert("Invalid Time Range", `${day}: Sleep time must be after wake up time.`);
        return;
      }
    }

    try {
      const profile = await getUserProfile();
      await saveUserProfile({ ...profile, weeklySleepSchedule: sleepSchedule });
      setSleepScheduleModalVisible(false);
    } catch (error) {
      Alert.alert("Save Error", "Failed to save sleep schedule. Please try again.");
      console.error("Error saving sleep schedule:", error);
    }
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
            <Pressable 
              onPress={() => setAvatarModalVisible(true)}
              accessible
              accessibilityLabel="Change avatar"
              accessibilityRole="button"
            >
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
            schedules.map((schedule) => {
              const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
              return (
                <View key={schedule.id} style={styles.listRow}>
                  <View>
                    <ThemedText style={[Typography.body, { color: theme.text }]}>
                      {schedule.label}
                    </ThemedText>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                      {dayNames[schedule.dayOfWeek]} • {schedule.startTime} - {schedule.endTime}
                    </ThemedText>
                  </View>
                  <Pressable onPress={() => handleDeleteSchedule(schedule.id)}>
                    <Feather name="trash-2" size={18} color={theme.error} />
                  </Pressable>
                </View>
              );
            })
          )}
        </View>

        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.sectionHeader}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              SLEEP SCHEDULE
            </ThemedText>
            <Pressable onPress={() => setSleepScheduleModalVisible(true)}>
              <Feather name="edit-2" size={20} color={theme.primary} />
            </Pressable>
          </View>

          {Object.entries(sleepSchedule).map(([day, times]) => {
            const dayNames = {
              sunday: "Sunday",
              monday: "Monday",
              tuesday: "Tuesday",
              wednesday: "Wednesday",
              thursday: "Thursday",
              friday: "Friday",
              saturday: "Saturday"
            };
            return (
              <View key={day} style={styles.listRow}>
                <ThemedText style={[Typography.body, { color: theme.text, flex: 1 }]}>
                  {dayNames[day as keyof typeof dayNames]}
                </ThemedText>
                <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
                  {times.wakeUp} - {times.sleep}
                </ThemedText>
              </View>
            );
          })}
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

      <Modal
        visible={scheduleModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setScheduleModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setScheduleModalVisible(false)}>
          <Pressable style={{ flex: 1, justifyContent: "flex-end" }} onPress={(e) => e.stopPropagation()}>
            <ThemedView style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
              <KeyboardAwareScrollView 
                contentContainerStyle={{ padding: Spacing.xl }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
                  Add Fixed Schedule
                </ThemedText>

                <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                  Label (e.g., Work, Class, Sleep)
                </ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
                  value={scheduleLabel}
                  onChangeText={setScheduleLabel}
                  placeholder="e.g., Part-time Job"
                  placeholderTextColor={theme.textSecondary}
                />

                <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                  Days of Week (select multiple)
                </ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.lg }}>
                  <View style={{ flexDirection: "row", gap: Spacing.sm }}>
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => {
                      const isSelected = selectedDays.includes(index);
                      return (
                        <Pressable
                          key={index}
                          style={[
                            styles.dayChip,
                            {
                              backgroundColor: isSelected ? theme.primary : theme.backgroundSecondary,
                            },
                          ]}
                          onPress={() => {
                            if (isSelected) {
                              setSelectedDays(selectedDays.filter((d) => d !== index));
                            } else {
                              setSelectedDays([...selectedDays, index].sort());
                            }
                          }}
                        >
                          <ThemedText
                            style={[
                              Typography.body,
                              { color: isSelected ? "#FFFFFF" : theme.text },
                            ]}
                          >
                            {day}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>

                <View style={{ flexDirection: "row", gap: Spacing.md, marginBottom: Spacing.lg }}>
                  <View style={{ flex: 1 }}>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                      Start Time
                    </ThemedText>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text, marginBottom: 0 }]}
                      value={startTime}
                      onChangeText={setStartTime}
                      placeholder="09:00"
                      placeholderTextColor={theme.textSecondary}
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                      End Time
                    </ThemedText>
                    <TextInput
                      style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text, marginBottom: 0 }]}
                      value={endTime}
                      onChangeText={setEndTime}
                      placeholder="17:00"
                      placeholderTextColor={theme.textSecondary}
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                </View>

                <View style={styles.modalButtons}>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => {
                      setScheduleModalVisible(false);
                      setScheduleLabel("");
                    }}
                  >
                    <ThemedText style={[Typography.body, { color: theme.text }]}>Cancel</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: theme.primary }]}
                    onPress={handleAddSchedule}
                  >
                    <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>Add</ThemedText>
                  </Pressable>
                </View>
              </KeyboardAwareScrollView>
            </ThemedView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={sleepScheduleModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSleepScheduleModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setSleepScheduleModalVisible(false)}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <ThemedView style={[styles.modalContent, { backgroundColor: theme.backgroundDefault, maxHeight: "90%" }]}>
              <KeyboardAwareScrollView>
                <ThemedText style={[Typography.title, { color: theme.text, marginBottom: Spacing.lg }]}>
                  Edit Sleep Schedule
                </ThemedText>

                {Object.entries(sleepSchedule).map(([day, times]) => {
                  const dayNames = {
                    sunday: "Sunday",
                    monday: "Monday",
                    tuesday: "Tuesday",
                    wednesday: "Wednesday",
                    thursday: "Thursday",
                    friday: "Friday",
                    saturday: "Saturday"
                  };
                  
                  return (
                    <View key={day} style={{ marginBottom: Spacing.lg }}>
                      <ThemedText style={[Typography.body, { color: theme.text, marginBottom: Spacing.sm, fontWeight: "600" }]}>
                        {dayNames[day as keyof typeof dayNames]}
                      </ThemedText>
                      
                      <View style={{ flexDirection: "row", gap: Spacing.md }}>
                        <View style={{ flex: 1 }}>
                          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                            Wake Up
                          </ThemedText>
                          <TextInput
                            style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text, marginBottom: 0 }]}
                            value={times.wakeUp}
                            onChangeText={(text) => {
                              setSleepSchedule({
                                ...sleepSchedule,
                                [day]: { ...times, wakeUp: text }
                              });
                            }}
                            placeholder="07:00"
                            placeholderTextColor={theme.textSecondary}
                            keyboardType="numbers-and-punctuation"
                          />
                        </View>
                        
                        <View style={{ flex: 1 }}>
                          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                            Sleep
                          </ThemedText>
                          <TextInput
                            style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text, marginBottom: 0 }]}
                            value={times.sleep}
                            onChangeText={(text) => {
                              setSleepSchedule({
                                ...sleepSchedule,
                                [day]: { ...times, sleep: text }
                              });
                            }}
                            placeholder="23:00"
                            placeholderTextColor={theme.textSecondary}
                            keyboardType="numbers-and-punctuation"
                          />
                        </View>
                      </View>
                    </View>
                  );
                })}

                <View style={styles.modalButtons}>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                    onPress={() => {
                      setSleepScheduleModalVisible(false);
                      loadData();
                    }}
                  >
                    <ThemedText style={[Typography.body, { color: theme.text }]}>Cancel</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: theme.primary }]}
                    onPress={handleSaveSleepSchedule}
                  >
                    <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>Save</ThemedText>
                  </Pressable>
                </View>
              </KeyboardAwareScrollView>
            </ThemedView>
          </Pressable>
        </Pressable>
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
  dayChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    minWidth: 60,
    alignItems: "center",
  },
});
