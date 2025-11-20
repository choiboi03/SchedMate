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
    return {
      id: `${task.id}-${formatDateToISO(date)}`,
      taskId: task.id,
      subjectId: task.subjectId,
      date: formatDateToISO(date),
      assignedMinutes: dailyMinutes,
      completedMinutes: 0,
      isCompleted: false,
    };
  });

  const totalAssigned = dailyMinutes * availableDays.length;
  const remainder = task.totalMinutes - totalAssigned;

  if (remainder !== 0 && subtasks.length > 0) {
    subtasks[subtasks.length - 1].assignedMinutes += remainder;
  }

  return subtasks;
}

export function assignTimeSlotsToSubtasks(
  subtasks: DailySubtask[],
  date: Date,
  fixedSchedules: FixedSchedule[]
): DailySubtask[] {
  const dateStr = formatDateToISO(date);
  const daySubtasks = subtasks.filter((st) => st.date === dateStr);
  const otherSubtasks = subtasks.filter((st) => st.date !== dateStr);

  if (daySubtasks.length === 0) {
    return subtasks;
  }

  const availableSlots = getAvailableTimeSlots(date, fixedSchedules);
  
  if (availableSlots.length === 0) {
    const unscheduledSubtasks = daySubtasks.map((st) => ({
      ...st,
      startTime: undefined,
      endTime: undefined,
    }));
    return [...otherSubtasks, ...unscheduledSubtasks];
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

  return [...otherSubtasks, ...scheduledSubtasks];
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
