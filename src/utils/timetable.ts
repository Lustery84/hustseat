import { CAMPUS_ROOMS, type CampusRoomEntry, type CampusSession } from "@/data/campusTimetable";
import type { SlotStatus, TimeSlot } from "@/types/study";

// Thứ 2 tuần 1 của học kỳ 20261 là ngày 21/8/2026.
export const SEMESTER_START = new Date(2026, 7, 21);
export const SEMESTER_WEEKS = 20;

const CAMPUS_BY_ID = new Map<string, CampusRoomEntry>(
  CAMPUS_ROOMS.map((entry) => [entry[0], entry]),
);

/** Số thứ trong tuần theo quy ước của TKB: 2 = thứ 2 ... 8 = chủ nhật. */
export function timetableDay(date: Date): number {
  const jsDay = date.getDay(); // 0 = chủ nhật
  return jsDay === 0 ? 8 : jsDay + 1;
}

function minutesOf(hhmm: number): number {
  return Math.floor(hhmm / 100) * 60 + (hhmm % 100);
}

function parseWeeks(weeks: string): Set<number> {
  const result = new Set<number>();
  for (const part of weeks.split(",")) {
    const [from, to] = part.split("-").map((n) => Number(n.trim()));
    if (Number.isNaN(from)) continue;
    const end = Number.isNaN(to) ? from : to;
    for (let w = from; w <= end; w++) result.add(w);
  }
  return result;
}

export function getSemesterWeek(date = new Date()): number {
  const diffMs =
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
    SEMESTER_START.getTime();
  return Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;
}

function sessionOverlaps(
  session: CampusSession,
  day: number,
  startMin: number,
  endMin: number,
  week: number,
): boolean {
  const [sessionDay, sessionStart, sessionEnd, weeks] = session;
  if (sessionDay !== day) return false;
  if (minutesOf(sessionStart) >= endMin || minutesOf(sessionEnd) <= startMin) return false;
  return parseWeeks(weeks).has(week);
}

/** Phòng có lớp học (hoặc bất kỳ buổi xếp lịch nào) vào lúc `date` không. */
export function isRoomInUse(roomId: string, date = new Date()): boolean {
  const entry = CAMPUS_BY_ID.get(roomId);
  if (!entry) return false;
  const week = getSemesterWeek(date);
  if (week < 1 || week > SEMESTER_WEEKS) return false;
  const day = timetableDay(date);
  const startMin = date.getHours() * 60 + date.getMinutes();
  const endMin = startMin + 1;
  return entry[2].some((session) => sessionOverlaps(session, day, startMin, endMin, week));
}

/** Lịch trống theo 6 khung giờ cố định, xét các buổi học trong tuần hiện tại. */
export function getRoomSlotStatuses(
  roomId: string,
  date = new Date(),
): Record<TimeSlot, SlotStatus> | null {
  const entry = CAMPUS_BY_ID.get(roomId);
  if (!entry) return null;
  const week = getSemesterWeek(date);
  const slots: TimeSlot[] = ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00"];
  const result = {} as Record<TimeSlot, SlotStatus>;
  for (const slot of slots) {
    const hour = Number(slot.slice(0, 2));
    const startMin = hour * 60;
    const endMin = startMin + 120;
    const busy = entry[2].some((session) => {
      const [, sessionStart, sessionEnd, weeks] = session;
      if (!parseWeeks(weeks).has(week)) return false;
      return minutesOf(sessionStart) < endMin && minutesOf(sessionEnd) > startMin;
    });
    result[slot] = busy ? "busy" : "free";
  }
  return result;
}

export const ALL_FREE_SLOTS: Record<TimeSlot, SlotStatus> = {
  "07:00": "free",
  "09:00": "free",
  "11:00": "free",
  "13:00": "free",
  "15:00": "free",
  "17:00": "free",
};

export const DAY_LABELS = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

export interface RoomSessionBlock {
  start: number; // phút tính từ 00:00
  end: number;
  subject: string;
}

/** Các buổi học của phòng trong một ngày, đã sắp xếp theo giờ. */
export function getRoomDaySessions(roomId: string, date: Date): RoomSessionBlock[] {
  const entry = CAMPUS_BY_ID.get(roomId);
  if (!entry) return [];
  const week = getSemesterWeek(date);
  if (week < 1 || week > SEMESTER_WEEKS) return [];
  const day = timetableDay(date);
  return entry[2]
    .filter((session) => session[0] === day && parseWeeks(session[3]).has(week))
    .map((session) => ({
      start: minutesOf(session[1]),
      end: minutesOf(session[2]),
      subject: session[4],
    }))
    .sort((a, b) => a.start - b.start);
}
