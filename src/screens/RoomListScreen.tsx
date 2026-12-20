import {
  ArrowCounterClockwise,
  CaretRight,
  Check,
  Heart,
  MagnifyingGlass,
  PlugsConnected,
  SlidersHorizontal,
  SpeakerSimpleSlash,
  ThermometerSimple,
  UsersThree,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { OccupancyMeter } from "@/components/OccupancyMeter";
import { RoomPhoto } from "@/components/RoomPhoto";
import { DEFAULT_FILTERS, TIME_SLOTS } from "@/data/rooms";
import { SLOT_PERIODS } from "@/types/study";
import type {
  Building,
  ListFilters,
  NavigateOptions,
  ReviewItem,
  Room,
  Screen,
  TimeSlot,
} from "@/types/study";
import {
  getCurrentTimeSlot,
  getLastUpdatedLabel,
  getOpenHoursStatus,
  getSlotStatusLabel,
  normalizeVietnamese,
} from "@/utils/format";

interface RoomListScreenProps {
  rooms: Room[];
  reviewsByRoom: Record<string, ReviewItem[]>;
  favoriteRoomIds: string[];
  filters: ListFilters;
  focusSearchTrigger: number;
  onChangeFilters: (next: ListFilters) => void;
  onToggleFavorite: (roomId: string) => void;
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
}

const TIME_OPTIONS: ("Hiện tại" | TimeSlot)[] = ["Hiện tại", ...TIME_SLOTS];
const BUILDING_OPTIONS: ("Tất cả" | Building)[] = ["Tất cả", "TQB", "B1", "C7", "D9"];

export function RoomListScreen({
  rooms,
  reviewsByRoom,
  favoriteRoomIds,
  filters,
  focusSearchTrigger,
  onChangeFilters,
  onToggleFavorite,
  onNavigate,
}: RoomListScreenProps) {
  const reduceMotion = useReducedMotion();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const activeFilterCount =
    (filters.time !== "Hiện tại" ? 1 : 0) +
    (!filters.availableOnly ? 1 : 0) +
    (filters.socketOnly ? 1 : 0) +
    (filters.coolOnly ? 1 : 0) +
    (filters.quietOnly ? 1 : 0) +
    (filters.groupOnly ? 1 : 0);

  useEffect(() => {
    if (focusSearchTrigger > 0) {
      searchInputRef.current?.focus();
    }
  }, [focusSearchTrigger]);

  const update = (patch: Partial<ListFilters>) => {
    onChangeFilters({ ...filters, ...patch });
  };

  const filtered = useMemo(() => {
    const normalizedQuery = normalizeVietnamese(filters.query);

    return rooms
      .filter((room) => {
        if (filters.building !== "Tất cả" && room.building !== filters.building) {
          return false;
        }
        if (filters.availableOnly) {
          if (filters.time === "Hiện tại") {
            const currentSlot = getCurrentTimeSlot();
            if (currentSlot) {
              if (room.slots[currentSlot] === "busy") return false;
            } else {
              const people = room.people ?? room.capacity;
              if (people >= room.capacity) return false;
            }
          } else {
            if (room.slots[filters.time] === "busy") return false;
          }
        }
        if (filters.socketOnly && (room.sockets ?? 0) < 20) {
          return false;
        }
        if (filters.coolOnly && (room.temp ?? 99) > 25) {
          return false;
        }
        if (filters.quietOnly && (!room.noise || room.noise === "Thảo luận")) {
          return false;
        }
        if (filters.groupOnly && room.noise !== "Thảo luận") {
          return false;
        }
        if (normalizedQuery) {
          const haystack = normalizeVietnamese(
            `${room.name} ${room.id} ${room.building} ${room.floor}`,
          );
          if (!haystack.includes(normalizedQuery)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (filters.time !== "Hiện tại") {
          const score = (status: string) => (status === "free" ? 0 : status === "limited" ? 1 : 2);
          const slotDiff = score(a.slots[filters.time]) - score(b.slots[filters.time]);
          if (slotDiff !== 0) return slotDiff;
        }
        if (filters.sortBy === "most_sockets") {
          return (b.sockets ?? 0) - (a.sockets ?? 0);
        }
        if (filters.sortBy === "least_crowded") {
          return (a.people ?? a.capacity) / a.capacity - (b.people ?? b.capacity) / b.capacity;
        }
        return b.capacity - (b.people ?? b.capacity) - (a.capacity - (a.people ?? a.capacity));
      });
  }, [rooms, filters]);

  const hasCustomFilter =
    filters.query !== "" ||
    filters.time !== "Hiện tại" ||
    filters.building !== "Tất cả" ||
    !filters.availableOnly ||
    filters.socketOnly ||
    filters.coolOnly ||
    filters.quietOnly ||
    filters.groupOnly ||
    filters.sortBy !== "most_free";

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="space-y-4"
    >
      {/* Compact Search & Filter Bar */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 shadow-[0_10px_28px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2">
          <div className="relative flex flex-1 items-center">
            <MagnifyingGlass
              size={18}
              className="pointer-events-none absolute left-3 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="room-search"
              type="text"
              value={filters.query}
              onChange={(event) => update({ query: event.target.value })}
              placeholder="Tìm tên phòng, mã (TQB-301)..."
              aria-label="Tìm phòng tự học"
              className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] py-2 pl-9 pr-9 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => update({ query: "" })}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((v) => !v)}
            aria-expanded={showAdvancedFilters}
            className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors active:scale-[0.98] ${
              showAdvancedFilters || activeFilterCount > 0
                ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
            }`}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>Lọc</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Building Segmented Control */}
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-[var(--surface-subtle)] p-1">
          {BUILDING_OPTIONS.map((item) => {
            const active = filters.building === item;
            const label =
              item === "Tất cả"
                ? "Tất cả"
                : item === "TQB"
                  ? "TQB · Thư viện"
                  : `${item} · Nhà ${item}`;
            return (
              <button
                key={item}
                type="button"
                onClick={() => update({ building: item })}
                className={`relative min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reduceMotion ? undefined : "list-building-pill"}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Collapsible Time Slot & Amenity Filters */}
        {showAdvancedFilters && (
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">Khung giờ</span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {filters.time === "Hiện tại" ? "Trực tiếp" : `Dự báo ${filters.time}`}
                </span>
              </div>
              <div className="no-scrollbar flex snap-x gap-1.5 overflow-x-auto pb-1">
                {TIME_OPTIONS.map((slot) => {
                  const active = filters.time === slot;
                  const period =
                    slot === "Hiện tại" ? null : SLOT_PERIODS.find((p) => p.key === slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => update({ time: slot })}
                      title={period?.label}
                      className={`min-h-[34px] shrink-0 snap-start rounded-lg border px-3 py-1 text-xs font-semibold whitespace-nowrap transition-transform active:scale-[0.98] ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                      }`}
                    >
                      {period
                        ? `${period.shortLabel} · ${period.label.split("· ")[1].split("–")[0]}`
                        : slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--text-muted)]">
                Tiện ích & Không gian
              </span>
              <div className="flex flex-wrap gap-1.5">
                <FilterChip
                  active={filters.availableOnly}
                  label="Còn chỗ"
                  icon={<Check size={13} weight="bold" aria-hidden="true" />}
                  onClick={() => update({ availableOnly: !filters.availableOnly })}
                />
                <FilterChip
                  active={filters.socketOnly}
                  label="Nhiều ổ cắm"
                  icon={<PlugsConnected size={13} aria-hidden="true" />}
                  onClick={() => update({ socketOnly: !filters.socketOnly })}
                />
                <FilterChip
                  active={filters.coolOnly}
                  label="Điều hòa mát"
                  icon={<ThermometerSimple size={13} aria-hidden="true" />}
                  onClick={() => update({ coolOnly: !filters.coolOnly })}
                />
                <FilterChip
                  active={filters.quietOnly}
                  label="Yên tĩnh"
                  icon={<SpeakerSimpleSlash size={13} aria-hidden="true" />}
                  onClick={() => update({ quietOnly: !filters.quietOnly, groupOnly: false })}
                />
                <FilterChip
                  active={filters.groupOnly}
                  label="Học nhóm"
                  icon={<UsersThree size={13} aria-hidden="true" />}
                  onClick={() => update({ groupOnly: !filters.groupOnly, quietOnly: false })}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Result Count */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="text-xs font-bold text-[var(--text-muted)]">
          {filtered.length} phòng phù hợp
        </div>
        {hasCustomFilter && (
          <button
            type="button"
            onClick={() => onChangeFilters(DEFAULT_FILTERS)}
            className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
          >
            Đặt lại
          </button>
        )}
      </div>

      {/* Room Cards or Empty State */}
      {filtered.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-6 py-10 text-center shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-muted)]">
            <MagnifyingGlass size={24} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-bold text-[var(--text-primary)]">
            Không tìm thấy phòng phù hợp
          </h2>
          <p className="mt-1 max-w-[28ch] text-sm text-[var(--text-muted)]">
            Hãy thử bỏ bớt bộ lọc hoặc chuyển sang khung giờ khác để xem thêm lựa chọn.
          </p>
          {hasCustomFilter && (
            <button
              type="button"
              onClick={() => onChangeFilters(DEFAULT_FILTERS)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.98]"
            >
              <ArrowCounterClockwise size={16} aria-hidden="true" />
              Đặt lại bộ lọc
            </button>
          )}
        </section>
      ) : (
        <div className="space-y-3">
          {filtered.map((room) => {
            const roomReviews = reviewsByRoom[room.id] ?? [];
            const hasIssueAlert = roomReviews.some((r) => r.isIssueAlert);
            const isFavorite = favoriteRoomIds.includes(room.id);
            const openStatus = getOpenHoursStatus(room.openHours);
            const selectedSlotStatus =
              filters.time === "Hiện tại" ? null : room.slots[filters.time];
            const report = room.crowdReport;
            const reportLabel =
              report && Date.now() < report.expiresAt
                ? getLastUpdatedLabel(report.updatedAt)
                : null;

            return (
              <button
                key={room.id}
                type="button"
                onClick={() =>
                  onNavigate("detail", {
                    roomId: room.id,
                    selectedSlot: filters.time === "Hiện tại" ? undefined : filters.time,
                  })
                }
                className="flex w-full items-start gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-left shadow-[0_12px_30px_rgba(15,23,42,0.05)] transition-transform hover:border-[var(--accent-border)] active:scale-[0.98]"
              >
                <RoomPhoto
                  src={room.image ?? ""}
                  alt={room.name}
                  className="h-[76px] w-[76px] shrink-0 rounded-xl"
                />

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                        <span>
                          {room.id} · {room.floor}
                        </span>
                        {openStatus.closingSoon && (
                          <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            {openStatus.label}
                          </span>
                        )}
                        {hasIssueAlert && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            <WarningCircle size={11} weight="fill" aria-hidden="true" />
                            Lưu ý
                          </span>
                        )}
                      </div>
                      <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                        {room.name}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={isFavorite ? `Bỏ lưu ${room.id}` : `Lưu ${room.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(room.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleFavorite(room.id);
                          }
                        }}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                          isFavorite
                            ? "text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Heart
                          size={16}
                          weight={isFavorite ? "fill" : "regular"}
                          aria-hidden="true"
                        />
                      </span>
                      <CaretRight
                        size={18}
                        className="text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {selectedSlotStatus ? (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        Khung {filters.time}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          selectedSlotStatus === "free"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : selectedSlotStatus === "limited"
                              ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                        }`}
                      >
                        {getSlotStatusLabel(selectedSlotStatus)}
                      </span>
                    </div>
                  ) : room.people !== undefined ? (
                    <OccupancyMeter people={room.people} capacity={room.capacity} compact />
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                      <span className="font-medium text-[var(--text-muted)]">
                        Sức chứa theo TKB
                      </span>
                      <span className="font-mono font-bold text-[var(--text-primary)]">
                        {room.capacity} chỗ
                      </span>
                    </div>
                  )}

                  {reportLabel && (
                    <div
                      className={`flex items-center justify-between gap-2 text-[11px] font-medium ${
                        reportLabel.stale
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      <span>
                        {report?.pulse === "thoang"
                          ? "Phòng thoáng"
                          : report?.pulse === "dong"
                            ? "Đang đông dần"
                            : "Sắp hết chỗ"}
                      </span>
                      <span>{reportLabel.label}</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

function FilterChip({
  active,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-transform active:scale-[0.98] ${
        active
          ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
