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
import { TutorialModal } from "@/components/TutorialModal";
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
  const [tutorialModalVisible, setTutorialModalVisible] = useState(false);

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
      Alert.alert("입력 오류", "이름을 입력해주세요.");
      return;
    }

    try {
      const profile = await getUserProfile();
      await saveUserProfile({ ...profile, name: editName.trim() });
      setUserName(editName.trim());
      setNameModalVisible(false);
    } catch (error) {
      Alert.alert("저장 오류", "이름 저장에 실패했습니다. 다시 시도해주세요.");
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
      Alert.alert("저장 오류", "아바타 저장에 실패했습니다. 다시 시도해주세요.");
      console.error("Error saving avatar:", error);
    }
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim()) {
      Alert.alert("입력 오류", "과목명을 입력해주세요.");
      return;
    }

    const hasDuplicate = subjects.some(
      (s) => s.name.toLowerCase() === newSubjectName.trim().toLowerCase()
    );

    if (hasDuplicate) {
      Alert.alert("중복 과목", "이미 존재하는 과목입니다.");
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
      Alert.alert("저장 오류", "과목 추가에 실패했습니다. 다시 시도해주세요.");
      console.error("Error adding subject:", error);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    try {
      const updatedSubjects = subjects.filter((s) => s.id !== subjectId);
      await saveSubjects(updatedSubjects);
      setSubjects(updatedSubjects);
    } catch (error) {
      Alert.alert("삭제 오류", "과목 삭제에 실패했습니다. 다시 시도해주세요.");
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
      Alert.alert("입력 오류", "일정 레이블을 입력해주세요.");
      return;
    }

    if (selectedDays.length === 0) {
      Alert.alert("입력 오류", "최소 하나의 요일을 선택해주세요.");
      return;
    }

    if (!validateTimeFormat(startTime)) {
      Alert.alert("잘못된 시간", "시작 시간은 HH:MM 형식이어야 합니다 (예: 09:00).");
      return;
    }

    if (!validateTimeFormat(endTime)) {
      Alert.alert("잘못된 시간", "종료 시간은 HH:MM 형식이어야 합니다 (예: 17:00).");
      return;
    }

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (endMinutes <= startMinutes) {
      Alert.alert("잘못된 시간 범위", "종료 시간은 시작 시간 이후여야 합니다.");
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
      Alert.alert("중복 일정", "일부 일정이 이미 존재하여 건너뜁니다.");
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
      Alert.alert("저장 오류", "일정 저장에 실패했습니다. 다시 시도해주세요.");
      console.error("Error saving schedule:", error);
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    try {
      const updatedSchedules = schedules.filter((s) => s.id !== scheduleId);
      await saveFixedSchedules(updatedSchedules);
      setSchedules(updatedSchedules);
    } catch (error) {
      Alert.alert("삭제 오류", "일정 삭제에 실패했습니다. 다시 시도해주세요.");
      console.error("Error deleting schedule:", error);
    }
  };

  const handleSaveSleepSchedule = async () => {
    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
    const dayNamesKorean = {
      sunday: "일요일",
      monday: "월요일",
      tuesday: "화요일",
      wednesday: "수요일",
      thursday: "목요일",
      friday: "금요일",
      saturday: "토요일"
    };
    
    for (const day of days) {
      const { wakeUp, sleep } = sleepSchedule[day];
      
      if (!validateTimeFormat(wakeUp)) {
        Alert.alert("잘못된 시간", `${dayNamesKorean[day]}: 기상 시간은 HH:MM 형식이어야 합니다 (예: 07:00).`);
        return;
      }
      
      if (!validateTimeFormat(sleep)) {
        Alert.alert("잘못된 시간", `${dayNamesKorean[day]}: 취침 시간은 HH:MM 형식이어야 합니다 (예: 23:00).`);
        return;
      }
      
      const wakeMinutes = timeToMinutes(wakeUp);
      const sleepMinutes = timeToMinutes(sleep);
      
      if (sleepMinutes <= wakeMinutes) {
        Alert.alert("잘못된 시간 범위", `${dayNamesKorean[day]}: 취침 시간은 기상 시간 이후여야 합니다.`);
        return;
      }
    }

    try {
      const profile = await getUserProfile();
      await saveUserProfile({ ...profile, weeklySleepSchedule: sleepSchedule });
      setSleepScheduleModalVisible(false);
    } catch (error) {
      Alert.alert("저장 오류", "수면 일정 저장에 실패했습니다. 다시 시도해주세요.");
      console.error("Error saving sleep schedule:", error);
    }
  };

  const selectedAvatarPreset = AVATAR_PRESETS.find((a) => a.id === userAvatar);

  return (
    <>
      <ScreenScrollView>
        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.md }]}>
            프로필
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
                  이름 수정
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.sectionHeader}>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              과목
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
              고정 일정
            </ThemedText>
            <Pressable onPress={() => setScheduleModalVisible(true)}>
              <Feather name="plus" size={20} color={theme.primary} />
            </Pressable>
          </View>

          {schedules.length === 0 ? (
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              고정 일정이 없습니다
            </ThemedText>
          ) : (
            schedules.map((schedule) => {
              const dayNames = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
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
              수면 일정
            </ThemedText>
            <Pressable onPress={() => setSleepScheduleModalVisible(true)}>
              <Feather name="edit-2" size={20} color={theme.primary} />
            </Pressable>
          </View>

          {Object.entries(sleepSchedule).map(([day, times]) => {
            const dayNames = {
              sunday: "일요일",
              monday: "월요일",
              tuesday: "화요일",
              wednesday: "수요일",
              thursday: "목요일",
              friday: "금요일",
              saturday: "토요일"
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
            도움말
          </ThemedText>
          <Pressable 
            style={styles.helpRow}
            onPress={() => setTutorialModalVisible(true)}
          >
            <View style={styles.menuItem}>
              <Feather name="help-circle" size={20} color={theme.primary} style={{ marginRight: Spacing.md }} />
              <ThemedText style={[Typography.body, { color: theme.text }]}>
                앱 사용법
              </ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        </View>

        <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.md }]}>
            알림
          </ThemedText>
          <View style={styles.listRow}>
            <ThemedText style={[Typography.body, { color: theme.text }]}>
              일일 리마인더
            </ThemedText>
            <ThemedText style={[Typography.caption, { color: theme.textSecondary }]}>
              곧 출시 예정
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
              아바타 선택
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

            <Button onPress={() => setAvatarModalVisible(false)}>완료</Button>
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
              이름 수정
            </ThemedText>

            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="이름을 입력하세요"
              placeholderTextColor={theme.textSecondary}
            />

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => setNameModalVisible(false)}
              >
                <ThemedText style={[Typography.body, { color: theme.text }]}>취소</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleSaveName}
              >
                <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>저장</ThemedText>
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
              과목 추가
            </ThemedText>

            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
              과목명
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={newSubjectName}
              onChangeText={setNewSubjectName}
              placeholder="예: 물리학"
              placeholderTextColor={theme.textSecondary}
            />

            <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
              색상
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
                <ThemedText style={[Typography.body, { color: theme.text }]}>취소</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.primary }]}
                onPress={handleAddSubject}
              >
                <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>추가</ThemedText>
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
                  고정 일정 추가
                </ThemedText>

                <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                  레이블 (예: 아르바이트, 수업, 취미)
                </ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
                  value={scheduleLabel}
                  onChangeText={setScheduleLabel}
                  placeholder="예: 아르바이트"
                  placeholderTextColor={theme.textSecondary}
                />

                <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                  요일 (복수 선택 가능)
                </ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.lg }}>
                  <View style={{ flexDirection: "row", gap: Spacing.sm }}>
                    {["일", "월", "화", "수", "목", "금", "토"].map((day, index) => {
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
                      시작 시간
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
                      종료 시간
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
                    <ThemedText style={[Typography.body, { color: theme.text }]}>취소</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: theme.primary }]}
                    onPress={handleAddSchedule}
                  >
                    <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>추가</ThemedText>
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
                  수면 일정 수정
                </ThemedText>

                {Object.entries(sleepSchedule).map(([day, times]) => {
                  const dayNames = {
                    sunday: "일요일",
                    monday: "월요일",
                    tuesday: "화요일",
                    wednesday: "수요일",
                    thursday: "목요일",
                    friday: "금요일",
                    saturday: "토요일"
                  };
                  
                  return (
                    <View key={day} style={{ marginBottom: Spacing.lg }}>
                      <ThemedText style={[Typography.body, { color: theme.text, marginBottom: Spacing.sm, fontWeight: "600" }]}>
                        {dayNames[day as keyof typeof dayNames]}
                      </ThemedText>
                      
                      <View style={{ flexDirection: "row", gap: Spacing.md }}>
                        <View style={{ flex: 1 }}>
                          <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.xs }]}>
                            기상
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
                            취침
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
                    <ThemedText style={[Typography.body, { color: theme.text }]}>취소</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: theme.primary }]}
                    onPress={handleSaveSleepSchedule}
                  >
                    <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>저장</ThemedText>
                  </Pressable>
                </View>
              </KeyboardAwareScrollView>
            </ThemedView>
          </Pressable>
        </Pressable>
      </Modal>

      <TutorialModal 
        visible={tutorialModalVisible}
        onClose={() => setTutorialModalVisible(false)}
      />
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
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  helpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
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
