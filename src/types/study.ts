export type Screen = "home" | "list" | "schedule" | "detail" | "session" | "review";

export type Building = "TQB" | "B1" | "C7" | "D9";

export type TimeSlot = "07:00" | "09:00" | "11:00" | "13:00" | "15:00" | "17:00";

export type SlotStatus = "free" | "limited" | "busy";

export type ReviewOrigin = "detail" | "session";

export type ReviewMode = "review" | "issue";

export type SortOption = "most_free" | "least_crowded" | "most_sockets";

export type CrowdPulse = "thoang" | "dong" | "het";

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
