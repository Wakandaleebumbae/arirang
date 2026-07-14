import { addDays, addMinutes, format, set } from "date-fns";

export const OPEN_HOUR = 18;
export const CLOSE_HOUR = 4; // 익일 04:00 마감
export const SLOT_MINUTES = 30;
export const TOTAL_OPEN_MINUTES = (24 - OPEN_HOUR + CLOSE_HOUR) * 60; // 600분 (10시간)
export const MIN_RESERVATION_MINUTES = 60;

export function isValidBusinessDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseBusinessDate(businessDate: string): Date {
  const [y, m, d] = businessDate.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getBusinessWindow(businessDate: string): { openAt: Date; closeAt: Date } {
  const base = parseBusinessDate(businessDate);
  const openAt = set(base, { hours: OPEN_HOUR, minutes: 0, seconds: 0, milliseconds: 0 });
  const closeAt = addMinutes(openAt, TOTAL_OPEN_MINUTES);
  return { openAt, closeAt };
}

export function timeStrToStartAt(businessDate: string, timeStr: string): Date {
  const [hh, mm] = timeStr.split(":").map(Number);
  const base = parseBusinessDate(businessDate);
  let startAt = set(base, { hours: hh, minutes: mm, seconds: 0, milliseconds: 0 });
  if (hh < OPEN_HOUR) {
    startAt = addDays(startAt, 1);
  }
  return startAt;
}

export function generateTimeSlots(): string[] {
  const slots: string[] = [];
  for (let minutesFromOpen = 0; minutesFromOpen < TOTAL_OPEN_MINUTES; minutesFromOpen += SLOT_MINUTES) {
    const hour = (OPEN_HOUR + Math.floor(minutesFromOpen / 60)) % 24;
    const minute = minutesFromOpen % 60;
    slots.push(`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
  }
  return slots;
}

export function generateDurationOptions(): number[] {
  const options: number[] = [];
  for (let m = MIN_RESERVATION_MINUTES; m <= TOTAL_OPEN_MINUTES; m += SLOT_MINUTES) {
    options.push(m);
  }
  return options;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}시간` : `${h}시간 30분`;
}

export function getCurrentBusinessDate(now: Date = new Date()): string {
  const adjusted = now.getHours() < CLOSE_HOUR ? addDays(now, -1) : now;
  return format(adjusted, "yyyy-MM-dd");
}

export function isWithinBusinessWindow(businessDate: string, startAt: Date, endAt: Date): boolean {
  const { openAt, closeAt } = getBusinessWindow(businessDate);
  return startAt >= openAt && endAt <= closeAt && startAt < endAt;
}
