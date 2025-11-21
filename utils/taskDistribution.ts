import { Task, DailySubtask, FixedSchedule, UserProfile, WeeklySleepSchedule } from "@/types";

function roundToNearest5(num: number): number {
  return Math.round(num / 5) * 5;
}

function getDaySchedule(weeklySleepSchedule: WeeklySleepSchedule, dayOfWeek: number): { wakeUp: string; sleep: string } {
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
  return weeklySleepSchedule[days[dayOfWeek]];
}

function calculateDailyFreeTime(
  date: Date,
  weeklySleepSchedule: WeeklySleepSchedule,
  fixedSchedules: FixedSchedule[]
): number {
  const dayOfWeek = date.getDay();
  const daySchedules = fixedSchedules.filter((s) => s.dayOfWeek === dayOfWeek);
  
  const { wakeUp, sleep } = getDaySchedule(weeklySleepSchedule, dayOfWeek);
  const totalAwakeMinutes = timeToMinutes(sleep) - timeToMinutes(wakeUp);
  
  const fixedMinutes = daySchedules.reduce((sum, schedule) => {
    return sum + (timeToMinutes(schedule.endTime) - timeToMinutes(schedule.startTime));
  }, 0);
  
  return totalAwakeMinutes - fixedMinutes;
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
  weeklySleepSchedule: WeeklySleepSchedule,
  fixedSchedules: FixedSchedule[]
): { start: string; end: string }[] {
  const dayOfWeek = date.getDay();
  const daySchedules = fixedSchedules.filter((s) => s.dayOfWeek === dayOfWeek);

  const { wakeUp, sleep } = getDaySchedule(weeklySleepSchedule, dayOfWeek);
  const slots: { start: string; end: string }[] = [];
  let currentTime = wakeUp;

  daySchedules.sort((a, b) => a.startTime.localeCompare(b.startTime));

  for (const schedule of daySchedules) {
    if (currentTime < schedule.startTime) {
      slots.push({ start: currentTime, end: schedule.startTime });
    }
    currentTime = schedule.endTime;
  }

  if (currentTime < sleep) {
    slots.push({ start: currentTime, end: sleep });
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
  userProfile: UserProfile,
  fixedSchedules: FixedSchedule[] = [],
  existingSubtasks: DailySubtask[] = []
): DailySubtask[] {
  const startDate = new Date(task.startDate);
  const endDate = new Date(task.endDate);

  const eligibleDays: Date[] = [];
  const dailyFreeTime: Map<string, number> = new Map();
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    if (isWeekdaySelected(currentDate, task.selectedWeekdays)) {
      const dateStr = formatDateToISO(currentDate);
      const freeTime = calculateDailyFreeTime(
        currentDate,
        userProfile.weeklySleepSchedule,
        fixedSchedules
      );

      const alreadyAssigned = existingSubtasks
        .filter((st) => st.date === dateStr)
        .reduce((sum, st) => sum + st.assignedMinutes, 0);

      const remainingFreeTime = freeTime - alreadyAssigned;

      if (remainingFreeTime > 0) {
        eligibleDays.push(new Date(currentDate));
        dailyFreeTime.set(dateStr, remainingFreeTime);
      }
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  if (eligibleDays.length === 0) {
    return [];
  }

  const totalWeight = Array.from(dailyFreeTime.values()).reduce(
    (sum, weight) => sum + weight,
    0
  );

  const effectiveTotalMinutes = Math.min(task.totalMinutes, totalWeight);

  const subtasks: DailySubtask[] = eligibleDays.map((date) => {
    const dateStr = formatDateToISO(date);
    const weight = dailyFreeTime.get(dateStr) || 0;
    const rawAssigned = (effectiveTotalMinutes * weight) / totalWeight;
    const assignedMinutes = Math.min(rawAssigned, weight);
    
    const assignedAmount = task.amountType === "quantity" && task.totalAmount
      ? (task.totalAmount * assignedMinutes) / task.totalMinutes
      : undefined;

    return {
      id: `${task.id}-${dateStr}`,
      taskId: task.id,
      subjectId: task.subjectId,
      date: dateStr,
      assignedMinutes,
      assignedAmount,
      completedMinutes: 0,
      isCompleted: false,
    };
  });

  subtasks.forEach((st) => {
    st.assignedMinutes = roundToNearest5(st.assignedMinutes);
    const maxFreeTime = dailyFreeTime.get(st.date) || 0;
    st.assignedMinutes = Math.min(st.assignedMinutes, maxFreeTime);
  });

  let totalAssigned = subtasks.reduce((sum, st) => sum + st.assignedMinutes, 0);
  let difference = effectiveTotalMinutes - totalAssigned;

  subtasks.sort((a, b) => {
    const weightA = dailyFreeTime.get(a.date) || 0;
    const weightB = dailyFreeTime.get(b.date) || 0;
    return weightB - weightA;
  });

  while (difference !== 0) {
    let adjusted = false;

    if (difference > 0) {
      for (const subtask of subtasks) {
        if (difference === 0) break;
        const maxFreeTime = dailyFreeTime.get(subtask.date) || 0;
        const availableSpace = maxFreeTime - subtask.assignedMinutes;
        const increment = Math.min(difference, 5, availableSpace);
        if (increment > 0) {
          subtask.assignedMinutes += increment;
          difference -= increment;
          adjusted = true;
        }
      }
    } else {
      for (let i = subtasks.length - 1; i >= 0 && difference < 0; i--) {
        const decrement = Math.min(Math.abs(difference), subtasks[i].assignedMinutes, 5);
        if (decrement > 0) {
          subtasks[i].assignedMinutes -= decrement;
          difference += decrement;
          adjusted = true;
        }
      }
    }

    if (!adjusted) {
      break;
    }
  }

  return subtasks;
}

export function assignTimeSlotsToSubtasks(
  daySubtasks: DailySubtask[],
  date: Date,
  weeklySleepSchedule: WeeklySleepSchedule,
  fixedSchedules: FixedSchedule[]
): DailySubtask[] {
  if (daySubtasks.length === 0) {
    return [];
  }

  const availableSlots = getAvailableTimeSlots(date, weeklySleepSchedule, fixedSchedules);
  
  if (availableSlots.length === 0) {
    return daySubtasks.map((st) => ({
      ...st,
      startTime: undefined,
      endTime: undefined,
    }));
  }

  let currentSlotIndex = 0;
  let currentSlotTime = timeToMinutes(availableSlots[0].start);
  const scheduledSubtasks: DailySubtask[] = [];

  for (const subtask of daySubtasks) {
    let remainingMinutes = subtask.assignedMinutes;
    let segmentIndex = 0;

    while (remainingMinutes > 0 && currentSlotIndex < availableSlots.length) {
      const slot = availableSlots[currentSlotIndex];
      const slotEnd = timeToMinutes(slot.end);
      const availableInSlot = slotEnd - currentSlotTime;

      if (availableInSlot <= 0) {
        currentSlotIndex++;
        if (currentSlotIndex < availableSlots.length) {
          currentSlotTime = timeToMinutes(availableSlots[currentSlotIndex].start);
        }
        continue;
      }

      const minutesToSchedule = Math.min(remainingMinutes, availableInSlot);
      const startTime = minutesToTime(currentSlotTime);
      const endTime = minutesToTime(currentSlotTime + minutesToSchedule);

      const segmentId = segmentIndex === 0 
        ? subtask.id 
        : `${subtask.id}-segment-${segmentIndex}`;

      scheduledSubtasks.push({
        ...subtask,
        id: segmentId,
        startTime,
        endTime,
        assignedMinutes: minutesToSchedule,
      });

      currentSlotTime += minutesToSchedule;
      remainingMinutes -= minutesToSchedule;
      segmentIndex++;

      if (currentSlotTime >= slotEnd) {
        currentSlotIndex++;
        if (currentSlotIndex < availableSlots.length) {
          currentSlotTime = timeToMinutes(availableSlots[currentSlotIndex].start);
        }
      }
    }

    if (remainingMinutes > 0) {
      scheduledSubtasks.push({
        ...subtask,
        id: `${subtask.id}-unscheduled`,
        startTime: undefined,
        endTime: undefined,
        assignedMinutes: remainingMinutes,
      });
    }
  }

  return scheduledSubtasks;
}

function formatDateToISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodaysSubtasks(
  allSubtasks: DailySubtask[],
  date: Date = new Date()
): DailySubtask[] {
  const todayStr = formatDateToISO(date);
  return allSubtasks.filter((subtask) => subtask.date === todayStr);
}

export function getSubtasksForDateRange(
  allSubtasks: DailySubtask[],
  startDate: Date,
  endDate: Date
): DailySubtask[] {
  const startStr = formatDateToISO(startDate);
  const endStr = formatDateToISO(endDate);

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

export function recalculateAverageMinutesPerUnit(
  completionRecords: any[]
): number {
  if (completionRecords.length === 0) {
    return 15;
  }

  const totalTime = completionRecords.reduce(
    (sum, record) => sum + record.timeSpent,
    0
  );
  const totalAmount = completionRecords.reduce(
    (sum, record) => sum + record.amountDone,
    0
  );

  if (totalAmount === 0) {
    return 15;
  }

  return totalTime / totalAmount;
}
