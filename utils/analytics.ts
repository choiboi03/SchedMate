import { DailySubtask, CompletionRecord, Subject } from "@/types";

export interface WeeklyReport {
  completionRate: number;
  totalMinutes: number;
  subjectBreakdown: { subjectId: string; minutes: number }[];
  bestSubject: string | null;
  averagePerDay: number;
}

export interface MonthlyReport {
  completionRate: number;
  totalMinutes: number;
  subjectBreakdown: { subjectId: string; minutes: number }[];
  bestSubject: string | null;
  totalDaysStudied: number;
  averagePerDay: number;
}

export function calculateWeeklyReport(
  subtasks: DailySubtask[],
  startDate: Date,
  endDate: Date
): WeeklyReport {
  const startStr = startDate.toISOString().split("T")[0];
  const endStr = endDate.toISOString().split("T")[0];

  const weekSubtasks = subtasks.filter(
    (s) => s.date >= startStr && s.date <= endStr
  );

  if (weekSubtasks.length === 0) {
    return {
      completionRate: 0,
      totalMinutes: 0,
      subjectBreakdown: [],
      bestSubject: null,
      averagePerDay: 0,
    };
  }

  const completedCount = weekSubtasks.filter((s) => s.isCompleted).length;
  const completionRate = (completedCount / weekSubtasks.length) * 100;
  const totalMinutes = weekSubtasks.reduce(
    (sum, s) => sum + s.completedMinutes,
    0
  );

  const subjectMap: { [key: string]: number } = {};
  weekSubtasks.forEach((s) => {
    subjectMap[s.subjectId] = (subjectMap[s.subjectId] || 0) + s.completedMinutes;
  });

  const subjectBreakdown = Object.entries(subjectMap).map(([subjectId, minutes]) => ({
    subjectId,
    minutes,
  }));

  subjectBreakdown.sort((a, b) => b.minutes - a.minutes);

  const bestSubject = subjectBreakdown.length > 0 ? subjectBreakdown[0].subjectId : null;

  const uniqueDays = new Set(weekSubtasks.map((s) => s.date)).size;
  const averagePerDay = uniqueDays > 0 ? totalMinutes / uniqueDays : 0;

  return {
    completionRate,
    totalMinutes,
    subjectBreakdown,
    bestSubject,
    averagePerDay,
  };
}

export function calculateMonthlyReport(
  subtasks: DailySubtask[],
  startDate: Date,
  endDate: Date
): MonthlyReport {
  const startStr = startDate.toISOString().split("T")[0];
  const endStr = endDate.toISOString().split("T")[0];

  const monthSubtasks = subtasks.filter(
    (s) => s.date >= startStr && s.date <= endStr
  );

  if (monthSubtasks.length === 0) {
    return {
      completionRate: 0,
      totalMinutes: 0,
      subjectBreakdown: [],
      bestSubject: null,
      totalDaysStudied: 0,
      averagePerDay: 0,
    };
  }

  const completedCount = monthSubtasks.filter((s) => s.isCompleted).length;
  const completionRate = (completedCount / monthSubtasks.length) * 100;
  const totalMinutes = monthSubtasks.reduce(
    (sum, s) => sum + s.completedMinutes,
    0
  );

  const subjectMap: { [key: string]: number } = {};
  monthSubtasks.forEach((s) => {
    subjectMap[s.subjectId] = (subjectMap[s.subjectId] || 0) + s.completedMinutes;
  });

  const subjectBreakdown = Object.entries(subjectMap).map(([subjectId, minutes]) => ({
    subjectId,
    minutes,
  }));

  subjectBreakdown.sort((a, b) => b.minutes - a.minutes);

  const bestSubject = subjectBreakdown.length > 0 ? subjectBreakdown[0].subjectId : null;

  const uniqueDays = new Set(
    monthSubtasks.filter((s) => s.completedMinutes > 0).map((s) => s.date)
  ).size;
  const averagePerDay = uniqueDays > 0 ? totalMinutes / uniqueDays : 0;

  return {
    completionRate,
    totalMinutes,
    subjectBreakdown,
    bestSubject,
    totalDaysStudied: uniqueDays,
    averagePerDay,
  };
}
