import { Task, DailySubtask, FixedSchedule } from "@/types";

function roundToNearest5(num: number): number {
  return Math.round(num / 5) * 5;
}

function isDateInRange(date: Date, startDate: Date, endDate: Date): boolean {
  return date >= startDate && date <= endDate;
}

function isWeekdaySelected(date: Date, selectedWeekdays: number[]): boolean {
  const dayOfWeek = date.getDay();
  return selectedWeekdays.includes(dayOfWeek);
}

function getAvailableDays(
  startDate: Date,
  endDate: Date,
  selectedWeekdays: number[],
  fixedSchedules: FixedSchedule[]
): Date[] {
  const availableDays: Date[] = [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    if (isWeekdaySelected(currentDate, selectedWeekdays)) {
      availableDays.push(new Date(currentDate));
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return availableDays;
}

function getAvailableTimeSlots(
  date: Date,
  fixedSchedules: FixedSchedule[]
): { start: string; end: string }[] {
  const dayOfWeek = date.getDay();
  const daySchedules = fixedSchedules.filter((s) => s.dayOfWeek === dayOfWeek);

  const slots: { start: string; end: string }[] = [];
  let currentTime = "09:00";

  daySchedules.sort((a, b) => a.startTime.localeCompare(b.startTime));

  for (const schedule of daySchedules) {
    if (currentTime < schedule.startTime) {
      slots.push({ start: currentTime, end: schedule.startTime });
    }
    currentTime = schedule.endTime;
  }

  if (currentTime < "22:00") {
    slots.push({ start: currentTime, end: "22:00" });
  }

  return slots;
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function distributeTask(
  task: Task,
  fixedSchedules: FixedSchedule[] = []
): DailySubtask[] {
  const startDate = new Date(task.startDate);
  const endDate = new Date(task.endDate);

  const availableDays = getAvailableDays(
    startDate,
    endDate,
    task.selectedWeekdays,
    fixedSchedules
  );

  if (availableDays.length === 0) {
    return [];
  }

  const dailyMinutes = roundToNearest5(task.totalMinutes / availableDays.length);

  const subtasks: DailySubtask[] = availableDays.map((date, index) => {
    const timeSlots = getAvailableTimeSlots(date, fixedSchedules);
    
    let startTime = "09:00";
    let endTime = "09:00";

    if (timeSlots.length > 0) {
      const firstSlot = timeSlots[0];
      const slotStart = timeToMinutes(firstSlot.start);
      const slotEnd = timeToMinutes(firstSlot.end);
      const slotDuration = slotEnd - slotStart;

      if (slotDuration >= dailyMinutes) {
        startTime = firstSlot.start;
        endTime = minutesToTime(slotStart + dailyMinutes);
      } else {
        startTime = firstSlot.start;
        endTime = firstSlot.end;
      }
    }

    return {
      id: `${task.id}-${date.toISOString().split("T")[0]}`,
      taskId: task.id,
      subjectId: task.subjectId,
      date: date.toISOString().split("T")[0],
      assignedMinutes: dailyMinutes,
      completedMinutes: 0,
      isCompleted: false,
      startTime,
      endTime,
    };
  });

  const totalAssigned = dailyMinutes * availableDays.length;
  const remainder = task.totalMinutes - totalAssigned;

  if (remainder !== 0 && subtasks.length > 0) {
    subtasks[subtasks.length - 1].assignedMinutes += remainder;
    
    const lastSubtask = subtasks[subtasks.length - 1];
    const startMinutes = timeToMinutes(lastSubtask.startTime!);
    lastSubtask.endTime = minutesToTime(startMinutes + lastSubtask.assignedMinutes);
  }

  return subtasks;
}

export function getTodaysSubtasks(
  allSubtasks: DailySubtask[],
  date: Date = new Date()
): DailySubtask[] {
  const todayStr = date.toISOString().split("T")[0];
  return allSubtasks.filter((subtask) => subtask.date === todayStr);
}

export function getSubtasksForDateRange(
  allSubtasks: DailySubtask[],
  startDate: Date,
  endDate: Date
): DailySubtask[] {
  const startStr = startDate.toISOString().split("T")[0];
  const endStr = endDate.toISOString().split("T")[0];

  return allSubtasks.filter(
    (subtask) => subtask.date >= startStr && subtask.date <= endStr
  );
}

export function updateAverageMinutesPerUnit(
  currentAverage: number,
  totalPreviousCompletions: number,
  newTimeSpent: number,
  newAmountDone: number
): number {
  if (newAmountDone === 0) return currentAverage;

  const newAverage = newTimeSpent / newAmountDone;

  if (totalPreviousCompletions === 0) {
    return newAverage;
  }

  const weight = 0.3;
  return currentAverage * (1 - weight) + newAverage * weight;
}
