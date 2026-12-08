import {
  ArrowRight,
  Buildings,
  Heart,
  MagnifyingGlass,
  PlugsConnected,
  SlidersHorizontal,
  SpeakerSimpleSlash,
  ThermometerSimple,
  Timer,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { OccupancyMeter } from "@/components/OccupancyMeter";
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
      ? (activeRoom.zones.find((z) => z.id === activeSession.zoneId) ?? null)
      : null;

  const buildingStats = (["TQB", "B1", "C7"] as Building[]).map((code) => {
    const group = rooms.filter((r) => r.building === code);
    const people = group.reduce((sum, r) => sum + r.people, 0);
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

  const bestRoom = [...rooms].sort((a, b) => a.people / a.capacity - b.people / b.capacity)[0];
  const bestStats = getOccupancyStatus(bestRoom.people, bestRoom.capacity);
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
              const stat = getOccupancyStatus(fav.people, fav.capacity);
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

      {/* Live Building Cards (Bento 1 + 2 layout) */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Tình trạng theo tòa nhà
          </h2>
          <span className="text-xs font-medium text-[var(--text-muted)]">Trực tiếp</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {buildingStats.map((item, idx) => {
            const isFeatured = idx === 0;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => onNavigate("schedule", { building: item.code })}
                className={`${
                  isFeatured ? "col-span-2" : "col-span-1"
                } flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-left shadow-[0_12px_30px_rgba(15,23,42,0.05)] transition-transform hover:border-[var(--accent-border)] active:scale-[0.98]`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {item.code}
                      </span>
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {item.roomCount} phòng
                      </span>
                    </div>
                    <div className="mt-1.5 truncate text-base font-bold text-[var(--text-primary)]">
                      {isFeatured ? item.info.name : item.info.shortName}
                    </div>
                  </div>
                  <Buildings
                    size={20}
                    weight="duotone"
                    className="shrink-0 text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                    aria-hidden="true"
                  />
                </div>

                <OccupancyMeter
                  people={item.people}
                  capacity={item.capacity}
                  compact={!isFeatured}
                  showBadge={isFeatured}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Recommended Room (Clean Photo Above Copy, Zero Overlays) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Gợi ý còn nhiều chỗ
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("list")}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-sm font-semibold text-[var(--accent)] dark:text-[var(--accent-soft-text)] active:scale-[0.98]"
          >
            Xem tất cả
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("detail", { roomId: bestRoom.id })}
          className="w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-left shadow-[0_14px_34px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.98]"
        >
          <RoomPhoto src={bestRoom.image} alt={bestRoom.name} className="aspect-video w-full" />

          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-muted)]">
                  {bestRoom.building} · {bestRoom.floor}
                </div>
                <h3 className="mt-0.5 truncate text-base font-bold text-[var(--text-primary)]">
                  {bestRoom.name}
                </h3>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                {bestStats.freeSeats} chỗ trống
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-primary)]">
                <PlugsConnected size={14} aria-hidden="true" />
                {bestRoom.sockets} ổ cắm
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-primary)]">
                <ThermometerSimple size={14} aria-hidden="true" />
                {bestRoom.temp}°C
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-primary)]">
                <SpeakerSimpleSlash size={14} aria-hidden="true" />
                {bestRoom.noise}
              </span>
            </div>
          </div>
        </button>
      </section>

      {/* Quick Filter Deep Links */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
          Lối tắt tìm nhanh
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate("list", {
                listFilters: {
                  query: "",
                  building: "Tất cả",
                  time: "Hiện tại",
                  availableOnly: true,
                  socketOnly: true,
                  coolOnly: false,
                  quietOnly: false,
                  sortBy: "most_sockets",
                },
              })
            }
            className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-left shadow-[0_10px_24px_rgba(15,23,42,0.04)] transition-transform active:scale-[0.98]"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
              <PlugsConnected size={20} weight="duotone" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--text-primary)]">Nhiều ổ cắm</div>
              <div className="text-xs text-[var(--text-muted)]">Từ 20 ổ trở lên</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigate("list", {
                listFilters: {
                  query: "",
                  building: "Tất cả",
                  time: "Hiện tại",
                  availableOnly: true,
                  socketOnly: false,
                  coolOnly: false,
                  quietOnly: true,
                  sortBy: "least_crowded",
                },
              })
            }
            className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-left shadow-[0_10px_24px_rgba(15,23,42,0.04)] transition-transform active:scale-[0.98]"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
              <SpeakerSimpleSlash size={20} weight="duotone" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--text-primary)]">Phòng yên tĩnh</div>
              <div className="text-xs text-[var(--text-muted)]">Tập trung ôn thi</div>
            </div>
          </button>
        </div>
      </section>
    </motion.div>
  );
}
