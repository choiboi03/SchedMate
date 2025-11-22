import React, { useState, useEffect, useMemo } from "react";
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
import { Task, Subject, UserProfile } from "@/types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export default function AddTaskScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, "AddTaskModal">>();
  const insets = useSafeAreaInsets();

  const editTask = route.params?.editTask;
  const isEditMode = !!editTask;

  const [currentStep, setCurrentStep] = useState(1);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [taskName, setTaskName] = useState("");
  
  const [amountType, setAmountType] = useState<"time" | "quantity">("quantity");
  const [amount, setAmount] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState("");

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
    try {
      setIsLoadingProfile(true);
      const loadedSubjects = await getSubjects();
      const loadedProfile = await getUserProfile();
      setSubjects(loadedSubjects);
      setProfile(loadedProfile);
      
      if (editTask && loadedSubjects.length > 0) {
        setSelectedSubjectId(editTask.subjectId);
        setTaskName(editTask.taskName || "");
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
    } finally {
      setIsLoadingProfile(false);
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

  const estimatedMinutes = useMemo(() => {
    const amountNum = parseInt(amount, 10);
    if (isNaN(amountNum) || amountNum <= 0 || !profile) return 0;
    
    if (amountType === "quantity") {
      return Math.round(amountNum * profile.averageMinutesPerUnit);
    }
    return amountNum;
  }, [amount, amountType, profile]);

  const [realSchedules, setRealSchedules] = useState<any[]>([]);
  const [realSubtasks, setRealSubtasks] = useState<any[]>([]);

  useEffect(() => {
    const loadRealData = async () => {
      if (currentStep === 3) {
        const schedules = await getFixedSchedules();
        const allSubtasks = await getSubtasks();
        setRealSchedules(schedules);
        const existing = isEditMode && editTask
          ? allSubtasks.filter((s) => s.taskId !== editTask.id)
          : allSubtasks;
        setRealSubtasks(existing);
      }
    };
    loadRealData();
  }, [currentStep, isEditMode, editTask]);

  const distributionPreview = useMemo(() => {
    if (currentStep !== 3 || !profile || selectedWeekdays.length === 0) {
      return [];
    }

    if (startDate >= endDate) {
      return [];
    }

    const totalMinutes = estimatedMinutes;
    if (totalMinutes <= 0) return [];

    const tempTask: Task = {
      id: "temp",
      subjectId: selectedSubjectId,
      totalMinutes,
      amountType,
      totalAmount: amountType === "quantity" ? parseInt(amount, 10) : undefined,
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
      selectedWeekdays,
      createdAt: new Date().toISOString(),
    };

    try {
      const preview = distributeTask(tempTask, profile, realSchedules, realSubtasks);
      
      return preview.map(st => ({
        date: st.date,
        minutes: st.assignedMinutes,
      }));
    } catch {
      return [];
    }
  }, [currentStep, profile, selectedWeekdays, estimatedMinutes, startDate, endDate, selectedSubjectId, amountType, amount, realSchedules, realSubtasks]);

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
      const currentProfile = await getUserProfile();
      if (!currentProfile) {
        setValidationError("프로필을 불러올 수 없습니다. 다시 시도해 주세요.");
        setIsSubmitting(false);
        return;
      }
      
      let totalMinutes = amountNum;
      if (amountType === "quantity") {
        totalMinutes = amountNum * currentProfile.averageMinutesPerUnit;
      }

      const newTask: Task = {
        id: isEditMode && editTask ? editTask.id : `task-${Date.now()}`,
        subjectId: selectedSubjectId,
        taskName: taskName.trim() || undefined,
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
      
      const newSubtasks = distributeTask(newTask, currentProfile, fixedSchedules, existingSubtasks);

      if (newSubtasks.length === 0) {
        setValidationError("선택한 기간에 가용 시간이 없습니다. 스케줄 또는 마감일을 조정해 주세요.");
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
                  setValidationError("과제 저장 중 문제가 발생했습니다. 다시 시도해 주세요.");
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
          setValidationError("과제 저장 중 문제가 발생했습니다. 다시 시도해 주세요.");
        } finally {
          setIsSubmitting(false);
        }
      }
    } catch (error) {
      setIsSubmitting(false);
      setValidationError("과제 처리 중 문제가 발생했습니다. 다시 시도해 주세요.");
    }
  };

  const handleNext = () => {
    setValidationError("");
    
    if (currentStep === 1) {
      if (!selectedSubjectId) {
        setValidationError("과목을 선택해주세요.");
        return;
      }
      if (!taskName.trim()) {
        setValidationError("과제명을 입력해주세요.");
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      const amountNum = parseInt(amount, 10);
      if (!amount || isNaN(amountNum) || amountNum <= 0) {
        setValidationError("분량을 입력해주세요.");
        return;
      }
      if (!profile) {
        setValidationError("프로필을 불러오는 중입니다. 잠시만 기다려주세요.");
        return;
      }
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (selectedWeekdays.length === 0) {
        setValidationError("학습 요일을 최소 하나 이상 선택해주세요.");
        return;
      }
      if (startDate >= endDate) {
        setValidationError("종료일은 시작일 이후여야 합니다.");
        return;
      }
      handleAddTask();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setValidationError("");
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    if (currentStep === 1) return selectedSubjectId !== "" && taskName.trim() !== "";
    if (currentStep === 2) {
      const amountNum = parseInt(amount, 10);
      return amount !== "" && !isNaN(amountNum) && amountNum > 0 && !isLoadingProfile && profile !== null;
    }
    if (currentStep === 3) return selectedWeekdays.length > 0 && startDate < endDate;
    return false;
  };

  const selectedSubject = subjects.find(s => s.id === selectedSubjectId);

  return (
    <ThemedView style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
      <View style={[styles.progressContainer, { backgroundColor: theme.backgroundDefault, borderBottomColor: theme.backgroundSecondary }]}>
        <View style={styles.progressBar}>
          {[1, 2, 3].map((step) => (
            <View
              key={step}
              style={[
                styles.progressDot,
                {
                  backgroundColor: step <= currentStep ? theme.primary : theme.backgroundSecondary,
                },
              ]}
            />
          ))}
        </View>
        <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginTop: Spacing.sm }]}>
          {currentStep}/3 단계
        </ThemedText>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
      >
        {currentStep === 1 && (
          <>
            <ThemedText style={[Typography.largeTitle, { color: theme.text, marginBottom: Spacing.md }]}>
              어떤 과제를 추가하시나요?
            </ThemedText>
            <ThemedText style={[Typography.body, { color: theme.textSecondary, marginBottom: Spacing.xxl }]}>
              과목과 과제명을 입력해주세요
            </ThemedText>

            <View style={styles.section}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                과목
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
                과제명
              </ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
                value={taskName}
                onChangeText={setTaskName}
                placeholder="예: 수학 문제집 3단원"
                placeholderTextColor={theme.textSecondary}
              />
            </View>
          </>
        )}

        {currentStep === 2 && (
          <>
            <ThemedText style={[Typography.largeTitle, { color: theme.text, marginBottom: Spacing.md }]}>
              얼마나 공부하실 건가요?
            </ThemedText>
            <ThemedText style={[Typography.body, { color: theme.textSecondary, marginBottom: Spacing.xxl }]}>
              시간 또는 문제 수를 입력해주세요
            </ThemedText>

            <View style={styles.section}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                선택한 과목
              </ThemedText>
              <View style={[styles.selectedSubjectBadge, { backgroundColor: selectedSubject?.color }]}>
                <ThemedText style={[Typography.body, { color: "#FFFFFF" }]}>
                  {selectedSubject?.name}
                </ThemedText>
              </View>
            </View>

            <View style={styles.section}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                분량 유형
              </ThemedText>
              <View style={styles.toggleRow}>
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
                  <Feather 
                    name="file-text" 
                    size={20} 
                    color={amountType === "quantity" ? "#FFFFFF" : theme.text} 
                    style={{ marginBottom: 4 }}
                  />
                  <ThemedText
                    style={[
                      Typography.caption,
                      { color: amountType === "quantity" ? "#FFFFFF" : theme.text },
                    ]}
                  >
                    문제 수
                  </ThemedText>
                </Pressable>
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
                  <Feather 
                    name="clock" 
                    size={20} 
                    color={amountType === "time" ? "#FFFFFF" : theme.text}
                    style={{ marginBottom: 4 }}
                  />
                  <ThemedText
                    style={[
                      Typography.caption,
                      { color: amountType === "time" ? "#FFFFFF" : theme.text },
                    ]}
                  >
                    시간 (분)
                  </ThemedText>
                </Pressable>
              </View>
            </View>

            <View style={styles.section}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                {amountType === "time" ? "총 시간 (분)" : "총 문제 수"}
              </ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder={amountType === "time" ? "예: 120" : "예: 50"}
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            {isLoadingProfile && (
              <View style={[styles.previewBox, { backgroundColor: theme.backgroundDefault }]}>
                <ThemedText style={[Typography.body, { color: theme.textSecondary, textAlign: "center" }]}>
                  프로필 불러오는 중...
                </ThemedText>
              </View>
            )}

            {!isLoadingProfile && estimatedMinutes > 0 && (
              <View style={[styles.previewBox, { backgroundColor: theme.backgroundDefault }]}>
                <View style={styles.previewRow}>
                  <Feather name="clock" size={20} color={theme.primary} />
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginLeft: Spacing.sm }]}>
                    예상 총 소요시간
                  </ThemedText>
                </View>
                <ThemedText style={[Typography.largeTitle, { color: theme.text, marginTop: Spacing.sm }]}>
                  {Math.floor(estimatedMinutes / 60)}시간 {estimatedMinutes % 60}분
                </ThemedText>
                {amountType === "quantity" && profile && (
                  <>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginTop: Spacing.xs }]}>
                      문제당 평균 {profile.averageMinutesPerUnit}분 기준
                    </ThemedText>
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginTop: Spacing.xs, fontStyle: "italic" }]}>
                      앱을 사용할수록 나에게 맞춰집니다
                    </ThemedText>
                  </>
                )}
              </View>
            )}
          </>
        )}

        {currentStep === 3 && (
          <>
            <ThemedText style={[Typography.largeTitle, { color: theme.text, marginBottom: Spacing.md }]}>
              언제 공부하실 건가요?
            </ThemedText>
            <ThemedText style={[Typography.body, { color: theme.textSecondary, marginBottom: Spacing.xxl }]}>
              기간과 요일을 선택해주세요
            </ThemedText>

            <View style={styles.section}>
              <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginBottom: Spacing.sm }]}>
                시작일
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
                      {startDate.toLocaleDateString('ko-KR')}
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
                종료일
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
                      {endDate.toLocaleDateString('ko-KR')}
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
                학습 요일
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

            {selectedWeekdays.length === 0 && (
              <View style={[styles.warningBox, { backgroundColor: theme.error + "20", borderColor: theme.error }]}>
                <Feather name="alert-circle" size={18} color={theme.error} />
                <ThemedText style={[Typography.caption, { color: theme.error, marginLeft: Spacing.sm }]}>
                  학습 요일을 최소 하나 이상 선택해주세요
                </ThemedText>
              </View>
            )}

            {startDate >= endDate && (
              <View style={[styles.warningBox, { backgroundColor: theme.error + "20", borderColor: theme.error }]}>
                <Feather name="alert-circle" size={18} color={theme.error} />
                <ThemedText style={[Typography.caption, { color: theme.error, marginLeft: Spacing.sm }]}>
                  종료일은 시작일 이후여야 합니다
                </ThemedText>
              </View>
            )}

            {distributionPreview.length > 0 && (
              <View style={[styles.previewBox, { backgroundColor: theme.backgroundDefault }]}>
                <View style={styles.previewRow}>
                  <Feather name="calendar" size={20} color={theme.primary} />
                  <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginLeft: Spacing.sm }]}>
                    날짜별 배정 미리보기
                  </ThemedText>
                </View>
                <View style={styles.distributionList}>
                  {distributionPreview.slice(0, 5).map((item, index) => {
                    const date = new Date(item.date);
                    const dayName = WEEKDAYS[date.getDay()];
                    const hours = Math.floor(item.minutes / 60);
                    const minutes = item.minutes % 60;
                    const timeStr = hours > 0 ? `${hours}시간 ${minutes}분` : `${minutes}분`;

                    return (
                      <View key={index} style={styles.distributionItem}>
                        <ThemedText style={[Typography.body, { color: theme.text }]}>
                          {date.getMonth() + 1}/{date.getDate()} ({dayName})
                        </ThemedText>
                        <ThemedText style={[Typography.body, { color: theme.primary, fontWeight: "600" }]}>
                          {timeStr}
                        </ThemedText>
                      </View>
                    );
                  })}
                  {distributionPreview.length > 5 && (
                    <ThemedText style={[Typography.caption, { color: theme.textSecondary, marginTop: Spacing.sm }]}>
                      외 {distributionPreview.length - 5}일
                    </ThemedText>
                  )}
                </View>
              </View>
            )}

            {distributionPreview.length === 0 && selectedWeekdays.length > 0 && startDate < endDate && (
              <View style={[styles.warningBox, { backgroundColor: theme.error + "20", borderColor: theme.error }]}>
                <Feather name="alert-circle" size={18} color={theme.error} />
                <ThemedText style={[Typography.caption, { color: theme.error, marginLeft: Spacing.sm }]}>
                  선택한 기간에 가용 시간이 없습니다
                </ThemedText>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.md, backgroundColor: theme.backgroundDefault, borderTopColor: theme.backgroundSecondary }]}>
        {validationError !== "" && (
          <View style={[styles.footerError, { backgroundColor: theme.error + "20", borderColor: theme.error }]}>
            <Feather name="alert-circle" size={16} color={theme.error} />
            <ThemedText style={[Typography.caption, { color: theme.error, marginLeft: Spacing.sm, flex: 1 }]}>
              {validationError}
            </ThemedText>
          </View>
        )}
        <View style={styles.buttonRow}>
          {currentStep > 1 && (
            <Pressable
              style={[styles.footerButton, styles.backButton, { backgroundColor: theme.backgroundSecondary }]}
              onPress={handlePrevious}
            >
              <Feather name="chevron-left" size={20} color={theme.text} />
              <ThemedText style={[Typography.body, { color: theme.text, marginLeft: Spacing.xs }]}>
                이전
              </ThemedText>
            </Pressable>
          )}
          <Pressable
            style={[
              styles.footerButton,
              styles.nextButton,
              {
                backgroundColor: canProceed() ? theme.primary : theme.backgroundSecondary,
                flex: currentStep === 1 ? 1 : undefined,
              },
            ]}
            onPress={handleNext}
            disabled={!canProceed() || isSubmitting}
          >
            <ThemedText style={[Typography.body, { color: canProceed() ? "#FFFFFF" : theme.textSecondary, marginRight: Spacing.xs }]}>
              {currentStep === 3 ? (isEditMode ? "변경사항 저장" : "과제 추가") : "다음"}
            </ThemedText>
            {currentStep < 3 && <Feather name="chevron-right" size={20} color={canProceed() ? "#FFFFFF" : theme.textSecondary} />}
          </Pressable>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  progressContainer: {
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.xl,
    alignItems: "center",
    borderBottomWidth: 1,
  },
  progressBar: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "center",
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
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
  selectedSubjectBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  toggleRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: Spacing.lg,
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
  previewBox: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  distributionList: {
    marginTop: Spacing.md,
  },
  distributionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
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
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  footerError: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    borderWidth: 1,
  },
  buttonRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  footerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
  },
  backButton: {
    minWidth: 100,
  },
  nextButton: {
    flex: 1,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
    borderWidth: 1,
  },
});
