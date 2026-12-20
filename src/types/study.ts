export type Screen = "home" | "list" | "schedule" | "detail" | "session" | "review";

export type Building = "TQB" | "B1" | "C7" | "D9";

export type TimeSlot = "07:00" | "09:00" | "11:00" | "13:00" | "15:00" | "17:00";

export interface SlotPeriod {
  key: TimeSlot;
  shortLabel: string;
  label: string;
  start: number; // phút tính từ 00:00
  end: number;
}

// Các tiết theo thời khóa biểu HUST (tiết 1-3, 4-6, 7-9, 10-12, 13-15, 16+).
export const SLOT_PERIODS: SlotPeriod[] = [
  {
    key: "07:00",
    shortLabel: "K1",
    label: "Kíp 1 · 06:45–09:10",
    start: 6 * 60 + 45,
    end: 9 * 60 + 10,
  },
  {
    key: "09:00",
    shortLabel: "K2",
    label: "Kíp 2 · 09:20–11:45",
    start: 9 * 60 + 20,
    end: 11 * 60 + 45,
  },
  {
    key: "11:00",
    shortLabel: "K3",
    label: "Kíp 3 · 12:30–14:55",
    start: 12 * 60 + 30,
    end: 14 * 60 + 55,
  },
  {
    key: "13:00",
    shortLabel: "K4",
    label: "Kíp 4 · 15:05–17:30",
    start: 15 * 60 + 5,
    end: 17 * 60 + 30,
  },
  {
    key: "15:00",
    shortLabel: "K5",
    label: "Kíp 5 · 18:00–20:25",
    start: 18 * 60,
    end: 20 * 60 + 25,
  },
  { key: "17:00", shortLabel: "K6", label: "Sau 20:25", start: 20 * 60 + 25, end: 22 * 60 },
];

export type SlotStatus = "free" | "limited" | "busy";

export type ReviewOrigin = "detail" | "session";

export type ReviewMode = "review" | "issue";

export type SortOption = "most_free" | "least_crowded" | "most_sockets";

export type CrowdPulse = "thoang" | "dong" | "het";

/** Cảm nhận mật độ do sinh viên cập nhật; tự hết hạn khi lớp mới bắt đầu. */
export interface CrowdReport {
  pulse: CrowdPulse;
  updatedAt: number;
  /** Thời điểm buổi học kế tiếp bắt đầu, sau đó báo cáo không còn hiệu lực. */
  expiresAt: number;
}

export type PomodoroMode = "stopwatch" | "pomo25" | "pomo50";

export type ThemeMode = "light" | "dark";

export interface Zone {
  id: string;
  code: string;
  label: string;
  location: string;
  seats: number;
  occupied: number;
  sockets: number;
  quietLevel: "Rất yên tĩnh" | "Yên tĩnh" | "Thảo luận";
}

export interface Room {
  id: string;
  name: string;
  building: Building;
  floor: string;
  openHours: string;
  wayfinding: string;
  capacity: number;
  slots: Record<TimeSlot, SlotStatus>;
  // Các trường dưới đây chỉ có ở phòng có dữ liệu điểm danh thực tế.
  people?: number;
  temp?: number;
  noise?: "Yên tĩnh" | "Rất yên tĩnh" | "Thảo luận";
  sockets?: number;
  image?: string;
  zones?: Zone[];
  crowdPulse?: CrowdPulse;
  crowdReport?: CrowdReport;
}

export interface ReviewItem {
  id: string;
  roomId: string;
  mode: ReviewMode;
  rating: number;
  tags: string[];
  comment: string;
  imageUrl?: string;
  imageName?: string;
  createdAt: number;
  author: string;
  isIssueAlert: boolean;
}

export interface ListFilters {
  query: string;
  time: "Hiện tại" | TimeSlot;
  building: "Tất cả" | Building;
  availableOnly: boolean;
  socketOnly: boolean;
  coolOnly: boolean;
  quietOnly: boolean;
  groupOnly: boolean;
  sortBy: SortOption;
}

export interface ActiveSession {
  roomId: string;
  zoneId: string;
  startedAt: number;
  seconds: number;
  crowdPulse?: CrowdPulse;
  crowdUpdatedAt?: number;
  goal?: string;
  pomodoroMode?: PomodoroMode;
}

export interface StudyHistoryItem {
  id: string;
  roomId: string;
  roomName: string;
  zoneLabel: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  goal?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  unread: boolean;
  roomId?: string;
  targetScreen?: Screen;
  building?: Building;
}

export interface NavigateOptions {
  roomId?: string;
  zoneId?: string;
  building?: Building;
  listFilters?: Partial<ListFilters>;
  selectedSlot?: TimeSlot;
  reviewOrigin?: ReviewOrigin;
  focusSearch?: boolean;
}
