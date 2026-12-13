import {
  ArrowRight,
  Heart,
  MagnifyingGlass,
  SlidersHorizontal,
  Timer,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { RoomPhoto } from "@/components/RoomPhoto";
import { BUILDING_INFO, DEFAULT_FILTERS } from "@/data/rooms";
import type {
  ActiveSession,
  Building,
  NavigateOptions,
  Room,
  Screen,
  StudyHistoryItem,
} from "@/types/study";
import { formatDuration, getOccupancyStatus, getTimeGreeting } from "@/utils/format";

interface HomeScreenProps {
  rooms: Room[];
  activeSession: ActiveSession | null;
  favoriteRoomIds: string[];
  studyHistory: StudyHistoryItem[];
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
}

export function HomeScreen({
  rooms,
  activeSession,
  favoriteRoomIds,
  studyHistory,
  onNavigate,
}: HomeScreenProps) {
  const reduceMotion = useReducedMotion();
  const greeting = getTimeGreeting();

  const activeRoom = activeSession
    ? (rooms.find((room) => room.id === activeSession.roomId) ?? null)
    : null;
  const activeZone =
    activeRoom && activeSession
      ? (activeRoom.zones?.find((z) => z.id === activeSession.zoneId) ?? null)
      : null;

  const buildingStats = (["TQB", "B1", "C7", "D9"] as Building[]).map((code) => {
    const group = rooms.filter((r) => r.building === code);
    const people = group.reduce((sum, r) => sum + (r.people ?? r.capacity), 0);
    const capacity = group.reduce((sum, r) => sum + r.capacity, 0);
    const status = getOccupancyStatus(people, capacity);
    return {
      code,
      info: BUILDING_INFO[code],
      roomCount: group.length,
      people,
      capacity,
      ...status,
    };
  });

  const bestRoom = [...rooms].sort(
    (a, b) => (a.people ?? a.capacity) / a.capacity - (b.people ?? b.capacity) / b.capacity,
  )[0];
  const bestStats = getOccupancyStatus(bestRoom.people ?? bestRoom.capacity, bestRoom.capacity);
  const favoriteRooms = favoriteRoomIds
    .map((id) => rooms.find((r) => r.id === id))
    .filter((r): r is Room => Boolean(r));
  const totalStudiedMinutes = Math.round(
    studyHistory.reduce((sum, item) => sum + item.durationSeconds, 0) / 60,
  );

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.22 }}
      className="space-y-5"
    >
      {/* Greeting & Search Jump */}
      <section className="space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
            {greeting}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)]">
            Hôm nay bạn muốn học ở đâu?
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("list", { listFilters: DEFAULT_FILTERS, focusSearch: true })}
          className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 text-left shadow-[0_10px_28px_rgba(15,23,42,0.05)] transition-transform active:scale-[0.98]"
        >
          <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-[var(--text-muted)]">
            <MagnifyingGlass
              size={19}
              className="shrink-0 text-[var(--text-primary)]"
              aria-hidden="true"
            />
            <span className="truncate">Tìm tên phòng, mã phòng, tòa nhà...</span>
          </span>
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-primary)]">
            <SlidersHorizontal size={16} aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* Active Session Live Banner */}
      {activeSession && activeRoom && (
        <section aria-label="Phiên ngồi học đang diễn ra">
          <button
            type="button"
            onClick={() => onNavigate("session")}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-tint)] p-4 text-left transition-transform active:scale-[0.98]"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex h-2 w-2 rounded-full bg-[var(--accent)]"
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
                  Đang ngồi học
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                  {formatDuration(activeSession.seconds)}
                </span>
              </div>
              <div className="truncate text-base font-bold text-[var(--text-primary)]">
                {activeRoom.name}
              </div>
              <div className="truncate text-xs font-medium text-[var(--text-muted)]">
                {activeRoom.id}
                {activeZone ? ` · ${activeZone.label}` : ""}
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-bold text-white whitespace-nowrap">
              <Timer size={15} weight="fill" aria-hidden="true" />
              Mở phiên
            </span>
          </button>
        </section>
      )}

      {/* Pinned Favorite Rooms */}
      {favoriteRooms.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Phòng quen của bạn</h2>
            {studyHistory.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate("session")}
                className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
              >
                {studyHistory.length} buổi · {totalStudiedMinutes}p đã học
              </button>
            )}
          </div>
          <div className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto pb-1">
            {favoriteRooms.map((fav) => {
              const stat = getOccupancyStatus(fav.people ?? fav.capacity, fav.capacity);
              return (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => onNavigate("detail", { roomId: fav.id })}
                  className="flex min-w-[168px] shrink-0 snap-start flex-col justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-left shadow-[0_8px_20px_rgba(15,23,42,0.04)] transition-transform hover:border-[var(--accent-border)] active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {fav.id}
                    </span>
                    <Heart
                      size={14}
                      weight="fill"
                      className="text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {fav.name}
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Còn {stat.freeSeats} chỗ
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact 3-Column Building Strip */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
            Theo tòa nhà
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("schedule")}
            className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
          >
            Xem sơ đồ
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {buildingStats.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => onNavigate("schedule", { building: item.code })}
              className="flex flex-col justify-between gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-left shadow-[0_8px_20px_rgba(15,23,42,0.04)] transition-transform hover:border-[var(--accent-border)] active:scale-[0.98]"
            >
              <span className="font-mono text-xs font-extrabold text-[var(--text-primary)]">
                {item.code}
              </span>
              <span className="truncate text-xs text-[var(--text-muted)]">
                {item.info.shortName}
              </span>
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {item.freeSeats} trống
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recommended Room (Clean Photo + Title + Free Seats Only) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
            Gợi ý trống nhất
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("list")}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-2 text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent-soft-text)] active:scale-[0.98]"
          >
            Tất cả phòng
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("detail", { roomId: bestRoom.id })}
          className="w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-left shadow-[0_12px_28px_rgba(15,23,42,0.05)] transition-transform active:scale-[0.98]"
        >
          <RoomPhoto
            src={bestRoom.image ?? ""}
            alt={bestRoom.name}
            className="aspect-video w-full"
          />
          <div className="flex items-center justify-between gap-3 p-3.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--text-muted)]">
                {bestRoom.id} · {bestRoom.floor}
              </div>
              <h3 className="mt-0.5 truncate text-base font-bold text-[var(--text-primary)]">
                {bestRoom.name}
              </h3>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              {bestStats.freeSeats} trống
            </span>
          </div>
        </button>
      </section>
    </motion.div>
  );
}
