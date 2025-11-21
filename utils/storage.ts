import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Task,
  DailySubtask,
  Subject,
  UserProfile,
  FixedSchedule,
  CompletionRecord,
  DEFAULT_SUBJECTS,
} from "@/types";

const KEYS = {
  TASKS: "@studyflow/tasks",
  SUBTASKS: "@studyflow/subtasks",
  SUBJECTS: "@studyflow/subjects",
  PROFILE: "@studyflow/profile",
  SCHEDULES: "@studyflow/schedules",
  COMPLETIONS: "@studyflow/completions",
};

export async function getTasks(): Promise<Task[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.TASKS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading tasks:", error);
    return [];
  }
}

export async function saveTasks(tasks: Task[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  } catch (error) {
    console.error("Error saving tasks:", error);
  }
}

export async function getSubtasks(): Promise<DailySubtask[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.SUBTASKS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading subtasks:", error);
    return [];
  }
}

export async function saveSubtasks(subtasks: DailySubtask[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SUBTASKS, JSON.stringify(subtasks));
  } catch (error) {
    console.error("Error saving subtasks:", error);
  }
}

export async function getSubjects(): Promise<Subject[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.SUBJECTS);
    return data ? JSON.parse(data) : DEFAULT_SUBJECTS;
  } catch (error) {
    console.error("Error loading subjects:", error);
    return DEFAULT_SUBJECTS;
  }
}

export async function saveSubjects(subjects: Subject[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SUBJECTS, JSON.stringify(subjects));
  } catch (error) {
    console.error("Error saving subjects:", error);
  }
}

const DEFAULT_SLEEP_SCHEDULE = {
  sunday: { wakeUp: "09:00", sleep: "22:00" },
  monday: { wakeUp: "07:00", sleep: "23:00" },
  tuesday: { wakeUp: "07:00", sleep: "23:00" },
  wednesday: { wakeUp: "07:00", sleep: "23:00" },
  thursday: { wakeUp: "07:00", sleep: "23:00" },
  friday: { wakeUp: "07:00", sleep: "23:00" },
  saturday: { wakeUp: "09:00", sleep: "22:00" },
};

export async function getUserProfile(): Promise<UserProfile> {
  try {
    const data = await AsyncStorage.getItem(KEYS.PROFILE);
    if (data) {
      const profile = JSON.parse(data);
      if (!profile.weeklySleepSchedule) {
        profile.weeklySleepSchedule = DEFAULT_SLEEP_SCHEDULE;
      }
      return profile;
    }
    return {
      name: "Student",
      avatar: "book",
      averageMinutesPerUnit: 10,
      completionHistory: {},
      weeklySleepSchedule: DEFAULT_SLEEP_SCHEDULE,
    };
  } catch (error) {
    console.error("Error loading profile:", error);
    return {
      name: "Student",
      avatar: "book",
      averageMinutesPerUnit: 10,
      completionHistory: {},
      weeklySleepSchedule: DEFAULT_SLEEP_SCHEDULE,
    };
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch (error) {
    console.error("Error saving profile:", error);
  }
}

export async function getFixedSchedules(): Promise<FixedSchedule[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.SCHEDULES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading schedules:", error);
    return [];
  }
}

export async function saveFixedSchedules(
  schedules: FixedSchedule[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SCHEDULES, JSON.stringify(schedules));
  } catch (error) {
    console.error("Error saving schedules:", error);
  }
}

export async function getCompletionRecords(): Promise<CompletionRecord[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.COMPLETIONS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error loading completion records:", error);
    return [];
  }
}

export async function saveCompletionRecords(
  records: CompletionRecord[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.COMPLETIONS, JSON.stringify(records));
  } catch (error) {
    console.error("Error saving completion records:", error);
  }
}

export async function initializeDefaultData(): Promise<void> {
  const subjects = await getSubjects();
  if (subjects.length === 0) {
    await saveSubjects(DEFAULT_SUBJECTS);
  }
}
