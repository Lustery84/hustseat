import type { SlotStatus, TimeSlot } from "@/types/study";
import { SLOT_PERIODS } from "@/types/study";

export function normalizeVietnamese(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function getTimeGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return "Chào buổi sáng";
  if (hour >= 11 && hour < 14) return "Chào buổi trưa";
  if (hour >= 14 && hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

export function formatVietnameseDate(date = new Date()): string {
  const weekdays = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
  const dayName = weekdays[date.getDay()];
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `Hôm nay, ${dayName} ${day}/${month}`;
}

export function formatClock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function formatClockTime(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatDuration(seconds: number): string {
  const hrs = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export function formatRelativeMinutes(timestamp: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() - timestamp) / 60000));
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHrs = Math.round(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs} giờ trước`;
  return `${Math.round(diffHrs / 24)} ngày trước`;
}

/** Nhãn "Cập nhật lần cuối", kèm cảnh báo khi dữ liệu đã quá 30 phút. */
export function getLastUpdatedLabel(
  timestamp: number,
  now = Date.now(),
): { label: string; stale: boolean } {
  const diffMin = Math.max(0, Math.floor((now - timestamp) / 60000));
  const stale = diffMin >= 30;
  if (diffMin < 1) return { label: "Vừa cập nhật", stale };
  if (diffMin < 60) return { label: `Cập nhật ${diffMin} phút trước`, stale };
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return {
    label: `Cập nhật ${hours} giờ${mins > 0 ? ` ${mins} phút` : ""} trước`,
    stale,
  };
}

/** Tên môn rút gọn cho khối lịch hẹp: giữ từ đầu và viết tắt các từ sau. */
export function shortenSubject(subject: string, maxWords = 3): string {
  const words = subject.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return subject;
  const abbreviations = new Map<string, number>();
  const kept = words.slice(0, maxWords).map((word) => word);
  for (const word of words.slice(maxWords)) {
    const initial = word[0].toUpperCase();
    abbreviations.set(initial, (abbreviations.get(initial) ?? 0) + 1);
  }
  const suffix = [...abbreviations.entries()]
    .map(([initial, count]) => (count > 1 ? `${initial}${count}` : initial))
    .join("");
  return `${kept.join(" ")} ${suffix}`.trim();
}

export function getOccupancyStatus(
  people: number,
  capacity: number,
): {
  percent: number;
  freeSeats: number;
  status: SlotStatus;
  label: string;
} {
  const safeCap = Math.max(1, capacity);
  const percent = Math.min(100, Math.round((people / safeCap) * 100));
  const freeSeats = Math.max(0, safeCap - people);
  if (freeSeats === 0 || percent >= 95) {
    return { percent, freeSeats, status: "busy", label: "Hết chỗ" };
  }
  if (percent >= 75) {
    return { percent, freeSeats, status: "limited", label: "Sắp đầy" };
  }
  return { percent, freeSeats, status: "free", label: "Còn chỗ" };
}

export function getSlotStatusLabel(status: SlotStatus): string {
  if (status === "free") return "Trống";
  if (status === "limited") return "Sắp đầy";
  return "Không trống";
}

// Khung giờ 2 tiếng gần nhất với thời điểm hiện tại (07, 09, 11, 13, 15, 17).
export function getCurrentTimeSlot(now = new Date()): TimeSlot | null {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const period = SLOT_PERIODS.find((p) => p.start <= nowMin && nowMin < p.end);
  return period ? period.key : null;
}

export function getSlotForecastNote(slot: string, status: SlotStatus): string {
  if (status === "free") {
    return `Khung ${slot}: Còn trống, thời điểm thuận lợi để vào học và dễ chọn vị trí có ổ điện.`;
  }
  if (status === "limited") {
    return `Khung ${slot}: Sắp đầy, nên đến sớm khoảng 10 phút để chọn dãy ngồi yên tĩnh.`;
  }
  return `Khung ${slot}: Không trống, phòng thường kín chỗ hoặc có lịch sinh hoạt tập trung.`;
}

export function getOpenHoursStatus(
  openHours: string,
  now = new Date(),
): {
  isOpen: boolean;
  closingSoon: boolean;
  label: string;
} {
  const match = openHours.match(/(\d{2}):(\d{2})\s*-\s*(\d{2}):(\d{2})/);
  if (!match) {
    return { isOpen: true, closingSoon: false, label: `Mở cửa ${openHours}` };
  }
  const openMins = Number(match[1]) * 60 + Number(match[2]);
  const closeMins = Number(match[3]) * 60 + Number(match[4]);
  const currentMins = now.getHours() * 60 + now.getMinutes();

  if (currentMins < openMins || currentMins >= closeMins) {
    return { isOpen: false, closingSoon: false, label: `Đã đóng · Mở ${match[1]}:${match[2]}` };
  }
  const remaining = closeMins - currentMins;
  if (remaining <= 35) {
    return { isOpen: true, closingSoon: true, label: `Sắp đóng (còn ${remaining}p)` };
  }
  return { isOpen: true, closingSoon: false, label: `Đang mở · đến ${match[3]}:${match[4]}` };
}
