export interface Subject {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  subjectId: string;
  totalMinutes: number;
  amountType: "time" | "quantity";
  totalAmount?: number;
  startDate: string;
  endDate: string;
  selectedWeekdays: number[];
  createdAt: string;
}

export interface DailySubtask {
  id: string;
  taskId: string;
  subjectId: string;
  date: string;
  assignedMinutes: number;
  assignedAmount?: number;
  completedMinutes: number;
  isCompleted: boolean;
  completionNotes?: string;
  actualAmount?: number;
  startTime?: string;
  endTime?: string;
  actualStartTime?: string;
  actualEndTime?: string;
}

export interface CompletionRecord {
  id: string;
  subtaskId: string;
  subjectId: string;
  date: string;
  timeSpent: number;
  startTime: string;
  endTime: string;
  amountDone: number;
  notes: string;
  createdAt: string;
}

export interface WeeklySleepSchedule {
  sunday: { wakeUp: string; sleep: string };
  monday: { wakeUp: string; sleep: string };
  tuesday: { wakeUp: string; sleep: string };
  wednesday: { wakeUp: string; sleep: string };
  thursday: { wakeUp: string; sleep: string };
  friday: { wakeUp: string; sleep: string };
  saturday: { wakeUp: string; sleep: string };
}

export interface UserProfile {
  name: string;
  avatar: string;
  averageMinutesPerUnit: number;
  completionHistory: { [subjectId: string]: { totalTime: number; totalAmount: number } };
  weeklySleepSchedule: WeeklySleepSchedule;
}

export interface FixedSchedule {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  label: string;
}

export const SUBJECT_COLORS = [
  "#B3D9FF",
  "#C1F0C1",
  "#FFD6E8",
  "#FFF4C1",
  "#E6D5FF",
  "#FFE4C1",
];

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: "1", name: "Mathematics", color: "#B3D9FF" },
  { id: "2", name: "Science", color: "#C1F0C1" },
  { id: "3", name: "English", color: "#FFD6E8" },
  { id: "4", name: "History", color: "#FFF4C1" },
];

export const AVATAR_PRESETS = [
  { id: "book", image: require("@/assets/avatars/book.png"), label: "Book" },
  { id: "graduation", image: require("@/assets/avatars/graduation.png"), label: "Graduation" },
  { id: "desk", image: require("@/assets/avatars/desk.png"), label: "Study Desk" },
];
