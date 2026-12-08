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
  ListFilters,
  NavigateOptions,
  NotificationItem,
  ReviewItem,
  ReviewOrigin,
  Room,
  Screen,
  ThemeMode,
  TimeSlot,
} from "@/types/study";

const THEME_STORAGE_KEY = "hust-seatfinder-theme";
const REVIEW_FORM_ID = "hust-review-form";

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [screen, setScreen] = useState<Screen>("home");
  const [history, setHistory] = useState<Screen[]>(["home"]);

  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [reviewsByRoom, setReviewsByRoom] = useState<Record<string, ReviewItem[]>>(INITIAL_REVIEWS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const [selectedRoomId, setSelectedRoomId] = useState<string>("TQB-301");
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | undefined>(undefined);
  const [selectedZoneByRoom, setSelectedZoneByRoom] = useState<Record<string, string>>({});

  const [scheduleBuilding, setScheduleBuilding] = useState<Building>("TQB");
  const [listFilters, setListFilters] = useState<ListFilters>(DEFAULT_FILTERS);
  const [focusSearchTrigger, setFocusSearchTrigger] = useState(0);

  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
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
  const selectedZoneId = selectedZoneByRoom[selectedRoom.id] ?? selectedRoom.zones[0]?.id ?? "";

  const handleCheckIn = (roomId: string, zoneId: string) => {
    if (activeSession?.roomId === roomId) {
      navigate("session");
      return;
    }

    setRooms((current) =>
      current.map((room) => {
        if (activeSession && room.id === activeSession.roomId) {
          return {
            ...room,
            people: Math.max(0, room.people - 1),
            zones: room.zones.map((z) =>
              z.id === activeSession.zoneId ? { ...z, occupied: Math.max(0, z.occupied - 1) } : z,
            ),
          };
        }
        if (room.id === roomId) {
          return {
            ...room,
            people: Math.min(room.capacity, room.people + 1),
            zones: room.zones.map((z) =>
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

    setRooms((current) =>
      current.map((room) =>
        room.id === endedRoomId
          ? {
              ...room,
              people: Math.max(0, room.people - 1),
              zones: room.zones.map((z) =>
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
    notify("Đã kết thúc phiên và cập nhật số chỗ trống");
  };

  const handleCrowdPulse = (roomId: string, pulse: CrowdPulse) => {
    setRooms((current) =>
      current.map((room) => (room.id === roomId ? { ...room, crowdPulse: pulse } : room)),
    );
    setActiveSession((current) =>
      current && current.roomId === roomId ? { ...current, crowdPulse: pulse } : current,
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
          subtitle: "Theo dõi tầng, dãy và giờ trống",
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
        <HomeScreen rooms={rooms} activeSession={activeSession} onNavigate={navigate} />
      )}

      {screen === "list" && (
        <RoomListScreen
          rooms={rooms}
          reviewsByRoom={reviewsByRoom}
          filters={listFilters}
          focusSearchTrigger={focusSearchTrigger}
          onChangeFilters={setListFilters}
          onNavigate={navigate}
        />
      )}

      {screen === "schedule" && (
        <ScheduleScreen
          rooms={rooms}
          building={scheduleBuilding}
          onChangeBuilding={setScheduleBuilding}
          onNavigate={navigate}
        />
      )}

      {screen === "detail" && (
        <RoomDetailScreen
          room={selectedRoom}
          reviews={reviewsByRoom[selectedRoom.id] ?? []}
          initialSlot={selectedSlot}
          selectedZoneId={selectedZoneId}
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
          rooms={rooms}
          onNavigate={navigate}
          onCrowdPulse={handleCrowdPulse}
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
