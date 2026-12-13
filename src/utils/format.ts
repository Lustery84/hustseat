import type { SlotStatus, TimeSlot } from "@/types/study";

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
  const hour = now.getHours();
  if (hour < 7 || hour >= 19) return null;
  const slotHour = hour % 2 === 0 ? hour - 1 : hour;
  const clamped = Math.min(17, Math.max(7, slotHour));
  return `${String(clamped).padStart(2, "0")}:00` as TimeSlot;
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
