import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  DEFAULT_FILTERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  INITIAL_ROOMS,
} from "@/data/rooms";
import { HomeScreen } from "@/screens/HomeScreen";
import { ReviewFooter, ReviewScreen } from "@/screens/ReviewScreen";
import { RoomDetailFooter, RoomDetailScreen } from "@/screens/RoomDetailScreen";
import { RoomListScreen } from "@/screens/RoomListScreen";
import { ScheduleScreen } from "@/screens/ScheduleScreen";
import { SessionScreen } from "@/screens/SessionScreen";
import type {
  ActiveSession,
  Building,
  CrowdPulse,
  CrowdReport,
  ListFilters,
  NavigateOptions,
  NotificationItem,
  ReviewItem,
  ReviewOrigin,
  Room,
  Screen,
  SlotStatus,
  StudyHistoryItem,
  ThemeMode,
  TimeSlot,
} from "@/types/study";
import { getCurrentTimeSlot } from "@/utils/format";
import {
  getRoomSlotStatuses,
  getSemesterWeek,
  isRoomInUse,
  getNextSessionStart,
} from "@/utils/timetable";

const THEME_STORAGE_KEY = "hust-seatfinder-theme";
const FAVORITES_STORAGE_KEY = "hust-seatfinder-favorites";
const SESSION_STORAGE_KEY = "hust-seatfinder-session";
const HISTORY_STORAGE_KEY = "hust-seatfinder-history";
const REVIEWS_STORAGE_KEY = "hust-seatfinder-reviews";
const NOTIFICATIONS_STORAGE_KEY = "hust-seatfinder-notifications";
const REVIEW_FORM_ID = "hust-review-form";

function loadStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getInitialSession(): ActiveSession | null {
  const saved = loadStoredJson<ActiveSession | null>(SESSION_STORAGE_KEY, null);
  if (!saved || !saved.roomId || !saved.startedAt) return null;
  return {
    ...saved,
    seconds: Math.max(0, Math.floor((Date.now() - saved.startedAt) / 1000)),
  };
}

function parseHashRoute(): { screen: Screen; roomId?: string } {
  if (typeof window === "undefined") return { screen: "home" };
  const raw = window.location.hash.replace(/^#\/?/, "");
  if (!raw) return { screen: "home" };
  const [segment, param] = raw.split("/");
  const validScreens: Screen[] = ["home", "list", "schedule", "detail", "session", "review"];
  if (validScreens.includes(segment as Screen)) {
    return { screen: segment as Screen, roomId: param ? decodeURIComponent(param) : undefined };
  }
  return { screen: "home" };
}

function buildHashRoute(screen: Screen, roomId?: string): string {
  if ((screen === "detail" || screen === "review") && roomId) {
    return `#/${screen}/${encodeURIComponent(roomId)}`;
  }
  return `#/${screen}`;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function App() {
  const initialRoute = parseHashRoute();
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [screen, setScreen] = useState<Screen>(initialRoute.screen);
  const [history, setHistory] = useState<Screen[]>([initialRoute.screen]);

  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [favoriteRoomIds, setFavoriteRoomIds] = useState<string[]>(() =>
    loadStoredJson<string[]>(FAVORITES_STORAGE_KEY, []),
  );
  const [reviewsByRoom, setReviewsByRoom] = useState<Record<string, ReviewItem[]>>(() =>
    loadStoredJson<Record<string, ReviewItem[]>>(REVIEWS_STORAGE_KEY, INITIAL_REVIEWS),
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStoredJson<NotificationItem[]>(NOTIFICATIONS_STORAGE_KEY, INITIAL_NOTIFICATIONS),
  );
  const [notificationOpen, setNotificationOpen] = useState(false);

  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoute.roomId ?? "TQB-301");
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | undefined>(undefined);
  const [selectedZoneByRoom, setSelectedZoneByRoom] = useState<Record<string, string>>({});

  const [scheduleBuilding, setScheduleBuilding] = useState<Building>("TQB");
  const [listFilters, setListFilters] = useState<ListFilters>(DEFAULT_FILTERS);
  const [focusSearchTrigger, setFocusSearchTrigger] = useState(0);

  const [activeSession, setActiveSession] = useState<ActiveSession | null>(getInitialSession);
  const [studyHistory, setStudyHistory] = useState<StudyHistoryItem[]>(() =>
    loadStoredJson<StudyHistoryItem[]>(HISTORY_STORAGE_KEY, []),
  );
  const [reviewOrigin, setReviewOrigin] = useState<ReviewOrigin>("detail");
  const [reviewCanSubmit, setReviewCanSubmit] = useState(false);

  const [toast, setToast] = useState("");
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!activeSession) return;
    const interval = window.setInterval(() => {
      setActiveSession((current) =>
        current
          ? {
              ...current,
              seconds: Math.max(0, Math.floor((Date.now() - current.startedAt) / 1000)),
            }
          : null,
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeSession?.roomId, activeSession?.startedAt]);

  useEffect(() => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteRoomIds));
  }, [favoriteRoomIds]);

  useEffect(() => {
    if (activeSession) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(activeSession));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, [activeSession]);

  useEffect(() => {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(studyHistory));
  }, [studyHistory]);

  useEffect(() => {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviewsByRoom));
  }, [reviewsByRoom]);

  useEffect(() => {
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    const nextHash = buildHashRoute(screen, selectedRoomId);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, [screen, selectedRoomId]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      if (parsed.roomId) {
        setSelectedRoomId(parsed.roomId);
      }
      setScreen(parsed.screen);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = (message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
      toastTimerRef.current = null;
    }, 3000);
  };

  const navigate = (to: Screen, options?: NavigateOptions) => {
    if (options?.roomId) {
      setSelectedRoomId(options.roomId);
    }
    if (options?.zoneId) {
      const targetRoomId = options.roomId ?? selectedRoomId;
      setSelectedZoneByRoom((prev) => ({ ...prev, [targetRoomId]: options.zoneId! }));
    }
    if (options?.selectedSlot !== undefined) {
      setSelectedSlot(options.selectedSlot);
    } else if (to === "detail") {
      setSelectedSlot(undefined);
    }
    if (options?.building) {
      setScheduleBuilding(options.building);
    }
    if (options?.listFilters) {
      setListFilters({ ...DEFAULT_FILTERS, ...options.listFilters });
    }
    if (options?.reviewOrigin) {
      setReviewOrigin(options.reviewOrigin);
    }
    if (options?.focusSearch) {
      setFocusSearchTrigger((n) => n + 1);
    }

    setNotificationOpen(false);
    setHistory((prev) => (prev[prev.length - 1] === to ? prev : [...prev, to]));
    setScreen(to);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const returnFromReview = (origin: ReviewOrigin, roomId: string) => {
    setSelectedRoomId(roomId);
    setNotificationOpen(false);
    setHistory((prev) => {
      const withoutTrailingReview = prev[prev.length - 1] === "review" ? prev.slice(0, -1) : prev;
      if (withoutTrailingReview[withoutTrailingReview.length - 1] === origin) {
        return withoutTrailingReview;
      }
      return [...withoutTrailingReview, origin];
    });
    setScreen(origin);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const goBack = () => {
    setHistory((prev) => {
      if (prev.length <= 1) {
        setScreen("home");
        return ["home"];
      }
      const nextStack = prev.slice(0, -1);
      setScreen(nextStack[nextStack.length - 1]);
      return nextStack;
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0];
  // Trạng thái khung giờ được tính lại theo tuần hiện tại từ TKB.
  const liveRooms = rooms.map((room) => ({
    ...room,
    slots: getRoomSlotStatuses(room.id) ?? room.slots,
  }));
  const liveSelectedRoom = liveRooms.find((r) => r.id === selectedRoom.id) ?? selectedRoom;
  const selectedZoneId = selectedZoneByRoom[selectedRoom.id] ?? selectedRoom.zones?.[0]?.id ?? "";
  const currentSlot = getCurrentTimeSlot();
  const semesterWeek = getSemesterWeek();
  const currentRoomStatus: SlotStatus | null = currentSlot
    ? liveSelectedRoom.slots[currentSlot]
    : null;
  const selectedRoomInUse = isRoomInUse(selectedRoom.id);

  const handleCheckIn = (roomId: string, zoneId: string) => {
    if (activeSession?.roomId === roomId) {
      navigate("session");
      return;
    }
    if (isRoomInUse(roomId)) {
      notify(`Phòng ${roomId} đang có lớp học, không thể vào ngồi lúc này`);
      return;
    }

    setRooms((current) =>
      current.map((room) => {
        if (activeSession && room.id === activeSession.roomId) {
          return {
            ...room,
            people: Math.max(0, (room.people ?? 0) - 1),
            zones: room.zones?.map((z) =>
              z.id === activeSession.zoneId ? { ...z, occupied: Math.max(0, z.occupied - 1) } : z,
            ),
          };
        }
        if (room.id === roomId) {
          return {
            ...room,
            people: Math.min(room.capacity, (room.people ?? 0) + 1),
            zones: room.zones?.map((z) =>
              z.id === zoneId ? { ...z, occupied: Math.min(z.seats, z.occupied + 1) } : z,
            ),
          };
        }
        return room;
      }),
    );

    setActiveSession({
      roomId,
      zoneId,
      startedAt: Date.now(),
      seconds: 0,
    });
    setSelectedRoomId(roomId);
    setSelectedZoneByRoom((prev) => ({ ...prev, [roomId]: zoneId }));
    navigate("session");
    notify(`Đã điểm danh tại phòng ${roomId}`);
  };

  const handleEndSession = () => {
    if (!activeSession) return;
    const endedRoomId = activeSession.roomId;
    const endedZoneId = activeSession.zoneId;
    const endedRoom = rooms.find((r) => r.id === endedRoomId);
    const endedZone = endedRoom?.zones?.find((z) => z.id === endedZoneId);
    const durationSeconds = Math.max(1, Math.floor((Date.now() - activeSession.startedAt) / 1000));

    const historyEntry: StudyHistoryItem = {
      id: `hist-${Date.now()}`,
      roomId: endedRoomId,
      roomName: endedRoom?.name ?? endedRoomId,
      zoneLabel: endedZone?.label ?? "Khu vực chung",
      startedAt: activeSession.startedAt,
      endedAt: Date.now(),
      durationSeconds,
      goal: activeSession.goal,
    };

    setStudyHistory((prev) => [historyEntry, ...prev].slice(0, 20));

    setRooms((current) =>
      current.map((room) =>
        room.id === endedRoomId
          ? {
              ...room,
              people: Math.max(0, (room.people ?? 0) - 1),
              zones: room.zones?.map((z) =>
                z.id === endedZoneId ? { ...z, occupied: Math.max(0, z.occupied - 1) } : z,
              ),
            }
          : room,
      ),
    );

    setActiveSession(null);
    setSelectedRoomId(endedRoomId);
    setSelectedSlot(undefined);
    setNotificationOpen(false);
    setHistory((prev) => {
      const withoutTrailingSession = prev[prev.length - 1] === "session" ? prev.slice(0, -1) : prev;
      if (withoutTrailingSession[withoutTrailingSession.length - 1] === "detail") {
        return withoutTrailingSession;
      }
      return [...withoutTrailingSession, "detail"];
    });
    setScreen("detail");
    window.scrollTo({ top: 0, behavior: "auto" });
    notify("Đã lưu phiên học & cập nhật số chỗ trống");
  };

  const handleToggleFavorite = (roomId: string) => {
    setFavoriteRoomIds((prev) => {
      const exists = prev.includes(roomId);
      const next = exists ? prev.filter((id) => id !== roomId) : [roomId, ...prev];
      notify(exists ? `Đã bỏ lưu ${roomId}` : `Đã lưu ${roomId} vào phòng quen`);
      return next;
    });
  };

  const handleUpdateSession = (patch: Partial<Pick<ActiveSession, "goal" | "pomodoroMode">>) => {
    setActiveSession((current) => (current ? { ...current, ...patch } : null));
  };

  const handleCrowdPulse = (roomId: string, pulse: CrowdPulse) => {
    const updatedAt = Date.now();
    const nextClass = getNextSessionStart(roomId);
    const crowdReport: CrowdReport = {
      pulse,
      updatedAt,
      expiresAt: nextClass ?? updatedAt + 4 * 60 * 60 * 1000,
    };
    setRooms((current) =>
      current.map((room) =>
        room.id === roomId ? { ...room, crowdPulse: pulse, crowdReport } : room,
      ),
    );
    setActiveSession((current) =>
      current && current.roomId === roomId
        ? { ...current, crowdPulse: pulse, crowdUpdatedAt: updatedAt }
        : current,
    );
    const label =
      pulse === "thoang" ? "Phòng thoáng" : pulse === "dong" ? "Đang đông dần" : "Sắp hết chỗ";
    notify(`Đã cập nhật tình trạng: ${label}`);
  };

  const handleOpenReview = (origin: ReviewOrigin, roomId: string) => {
    setSelectedRoomId(roomId);
    setReviewOrigin(origin);
    setReviewCanSubmit(false);
    navigate("review", { reviewOrigin: origin, roomId });
  };

  const handleSubmitReview = (
    roomId: string,
    payload: Omit<ReviewItem, "id" | "roomId" | "createdAt" | "author">,
  ) => {
    const newItem: ReviewItem = {
      id: `rev-${Date.now()}`,
      roomId,
      createdAt: Date.now(),
      author: "Sinh viên HUST",
      ...payload,
    };

    setReviewsByRoom((current) => ({
      ...current,
      [roomId]: [newItem, ...(current[roomId] ?? [])],
    }));

    if (payload.isIssueAlert) {
      setNotifications((current) => [
        {
          id: `notif-${Date.now()}`,
          title: `Cập nhật sự cố tại ${roomId}`,
          body: payload.comment || payload.tags.join(", ") || "Sinh viên vừa gửi báo cáo sự cố.",
          timeLabel: "Vừa xong",
          unread: true,
          roomId,
          targetScreen: "detail",
        },
        ...current,
      ]);
    }

    returnFromReview(reviewOrigin, roomId);
    notify(
      payload.mode === "issue" ? "Đã gửi báo cáo sự cố phòng học" : "Đã lưu đánh giá. Cảm ơn bạn!",
    );
  };

  const handleSelectNotification = (item: NotificationItem) => {
    setNotifications((current) =>
      current.map((n) => (n.id === item.id ? { ...n, unread: false } : n)),
    );
    setNotificationOpen(false);
    if (item.targetScreen === "detail" && item.roomId) {
      navigate("detail", { roomId: item.roomId });
    } else if (item.targetScreen === "schedule" && item.building) {
      navigate("schedule", { building: item.building });
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((current) => current.map((n) => ({ ...n, unread: false })));
  };

  const reviewTargetRoom =
    reviewOrigin === "session" && activeSession
      ? (rooms.find((r) => r.id === activeSession.roomId) ?? selectedRoom)
      : selectedRoom;

  const headerConfig: {
    title?: string;
    subtitle?: string;
    onBack?: () => void;
    showBottomNav: boolean;
  } = (() => {
    switch (screen) {
      case "list":
        return {
          title: "Tìm phòng học",
          subtitle: "Bộ lọc trực tiếp & khung giờ",
          showBottomNav: true,
        };
      case "schedule":
        return {
          title: "Sơ đồ tòa & Lịch",
          subtitle: `Theo dõi tầng, dãy và giờ trống${semesterWeek >= 1 && semesterWeek <= 20 ? ` · Tuần ${semesterWeek}` : ""}`,
          showBottomNav: true,
        };
      case "session":
        return {
          title: "Phiên ngồi học",
          subtitle: activeSession ? `Phòng ${activeSession.roomId}` : "Chưa có phiên hoạt động",
          onBack: () => navigate("home"),
          showBottomNav: true,
        };
      case "detail":
        return {
          title: selectedRoom.id,
          subtitle: `${selectedRoom.building} · ${selectedRoom.floor}`,
          onBack: goBack,
          showBottomNav: false,
        };
      case "review":
        return {
          title: "Đánh giá & Báo cáo",
          subtitle: `${reviewTargetRoom.building} · ${reviewTargetRoom.name}`,
          onBack: () => returnFromReview(reviewOrigin, reviewTargetRoom.id),
          showBottomNav: false,
        };
      default:
        return {
          showBottomNav: true,
        };
    }
  })();

  const stickyFooter =
    screen === "detail" ? (
      <RoomDetailFooter
        room={selectedRoom}
        selectedZoneId={selectedZoneId}
        activeSession={activeSession}
        inUse={selectedRoomInUse}
        currentStatus={currentRoomStatus}
        onCheckIn={handleCheckIn}
        onGoSession={() => navigate("session")}
      />
    ) : screen === "review" ? (
      <ReviewFooter formId={REVIEW_FORM_ID} origin={reviewOrigin} canSubmit={reviewCanSubmit} />
    ) : undefined;

  return (
    <AppShell
      screen={screen}
      title={headerConfig.title}
      subtitle={headerConfig.subtitle}
      onBack={headerConfig.onBack}
      showBottomNav={headerConfig.showBottomNav}
      activeSession={activeSession}
      onNavigate={(to) => navigate(to)}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
      notifications={notifications}
      notificationOpen={notificationOpen}
      onToggleNotifications={setNotificationOpen}
      onSelectNotification={handleSelectNotification}
      onMarkAllRead={handleMarkAllRead}
      toast={toast}
      onDismissToast={() => setToast("")}
      stickyFooter={stickyFooter}
    >
      {screen === "home" && (
        <HomeScreen
          rooms={rooms}
          activeSession={activeSession}
          favoriteRoomIds={favoriteRoomIds}
          studyHistory={studyHistory}
          onNavigate={navigate}
        />
      )}

      {screen === "list" && (
        <RoomListScreen
          rooms={liveRooms}
          reviewsByRoom={reviewsByRoom}
          favoriteRoomIds={favoriteRoomIds}
          filters={listFilters}
          focusSearchTrigger={focusSearchTrigger}
          onChangeFilters={setListFilters}
          onToggleFavorite={handleToggleFavorite}
          onNavigate={navigate}
        />
      )}

      {screen === "schedule" && (
        <ScheduleScreen
          rooms={liveRooms}
          building={scheduleBuilding}
          onChangeBuilding={setScheduleBuilding}
          onNavigate={navigate}
        />
      )}

      {screen === "detail" && (
        <RoomDetailScreen
          room={liveSelectedRoom}
          reviews={reviewsByRoom[selectedRoom.id] ?? []}
          initialSlot={selectedSlot}
          selectedZoneId={selectedZoneId}
          isFavorite={favoriteRoomIds.includes(selectedRoom.id)}
          onToggleFavorite={() => handleToggleFavorite(selectedRoom.id)}
          onSelectZone={(zoneId) =>
            setSelectedZoneByRoom((prev) => ({ ...prev, [selectedRoom.id]: zoneId }))
          }
          onNavigate={navigate}
          onOpenReview={() => handleOpenReview("detail", selectedRoom.id)}
        />
      )}

      {screen === "session" && (
        <SessionScreen
          activeSession={activeSession}
          studyHistory={studyHistory}
          rooms={rooms}
          onNavigate={navigate}
          onCrowdPulse={handleCrowdPulse}
          onUpdateSession={handleUpdateSession}
          onOpenReview={() => handleOpenReview("session", activeSession?.roomId ?? selectedRoom.id)}
          onEndSession={handleEndSession}
        />
      )}

      {screen === "review" && (
        <ReviewScreen
          room={reviewTargetRoom}
          origin={reviewOrigin}
          formId={REVIEW_FORM_ID}
          onSubmit={handleSubmitReview}
          onValidationChange={setReviewCanSubmit}
        />
      )}
    </AppShell>
  );
}
