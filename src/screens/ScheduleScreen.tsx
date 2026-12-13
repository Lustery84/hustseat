import {
  Buildings,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Check,
  Info,
  Prohibit,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { BUILDING_INFO } from "@/data/rooms";
import type { Building, NavigateOptions, Room, Screen } from "@/types/study";
import { DAY_LABELS, getRoomDaySessions, getSemesterWeek } from "@/utils/timetable";

interface ScheduleScreenProps {
  rooms: Room[];
  building: Building;
  onChangeBuilding: (building: Building) => void;
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
}

const HOUR_START = 7;
const HOUR_END = 21;
const HOURS = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
const DAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatShortDate(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

function formatClock(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

export function ScheduleScreen({
  rooms,
  building,
  onChangeBuilding,
  onNavigate,
}: ScheduleScreenProps) {
  const reduceMotion = useReducedMotion();
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const buildingRooms = useMemo(
    () => rooms.filter((r) => r.building === building),
    [rooms, building],
  );

  const floors = useMemo(
    () =>
      Array.from(new Set(buildingRooms.map((r) => r.floor))).sort(
        (a, b) => parseInt(a.replace(/\D/g, "")) - parseInt(b.replace(/\D/g, "")),
      ),
    [buildingRooms],
  );

  const [selectedFloor, setSelectedFloor] = useState<string>(floors[0] ?? "");

  useEffect(() => {
    if (floors.length > 0 && !floors.includes(selectedFloor)) {
      setSelectedFloor(floors[0]);
    }
  }, [floors, selectedFloor]);

  const floorRooms = buildingRooms
    .filter((r) => r.floor === selectedFloor)
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

  const isToday = selectedDate.toDateString() === new Date().toDateString();
  const nowMin = isToday ? new Date().getHours() * 60 + new Date().getMinutes() : null;
  const week = getSemesterWeek(selectedDate);
  const buildingInfo = BUILDING_INFO[building];

  const roomBlocks = useMemo(
    () =>
      new Map(
        buildingRooms.map((room) => [room.id, getRoomDaySessions(room.id, selectedDate)] as const),
      ),
    [buildingRooms, selectedDate],
  );

  const busyRoomCount = buildingRooms.filter((r) => (roomBlocks.get(r.id) ?? []).length > 0).length;

  // Thanh thời gian: cả ngày, nhưng thu hẹp quanh giờ hiện tại khi xem hôm nay.
  const [rangeStart, rangeEnd] = useMemo(() => {
    const start = HOUR_START * 60;
    const end = HOUR_END * 60;
    if (nowMin === null) return [start, end] as const;
    return [Math.max(start, nowMin - 120), Math.min(end, nowMin + 180)] as const;
  }, [nowMin]);

  const visibleHours = HOURS.filter((h) => h * 60 < rangeEnd && (h + 1) * 60 > rangeStart);
  const totalMinutes = Math.max(60, rangeEnd - rangeStart);
  const position = (minute: number) => ((minute - rangeStart) / totalMinutes) * 100;

  const dateLabel = `${DAY_LABELS[selectedDate.getDay()]} · ${formatShortDate(selectedDate)}${
    isToday ? " (hôm nay)" : ""
  }`;

  const allBlocks = buildingRooms.flatMap((room) => roomBlocks.get(room.id) ?? []);
  const hourLoads = HOURS.map((h) => ({
    hour: h,
    count: allBlocks.filter((b) => b.start < (h + 1) * 60 && b.end > h * 60).length,
  }));
  const busiestHour = [...hourLoads].sort((a, b) => b.count - a.count)[0];
  const quietHour = [...hourLoads].sort((a, b) => a.count - b.count)[0];

  const weekDays = useMemo(() => {
    const today = new Date();
    const monday = addDays(today, -((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, []);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="space-y-5"
    >
      {/* Building Switcher */}
      <section className="space-y-3">
        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.04)]">
          {(["TQB", "B1", "C7", "D9"] as Building[]).map((item) => {
            const active = building === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onChangeBuilding(item)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl px-2 py-1.5 transition-colors ${
                  active
                    ? "text-white"
                    : "text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reduceMotion ? undefined : "schedule-building-pill"}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-xl bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 font-mono text-sm font-bold">{item}</span>
                <span
                  className={`relative z-10 text-xs font-medium ${
                    active ? "text-white/90" : "text-[var(--text-muted)]"
                  }`}
                >
                  {item === "TQB" ? "Thư viện" : `Nhà ${item}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Building Summary Strip */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_10px_28px_rgba(15,23,42,0.04)]">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
              <Buildings size={22} weight="duotone" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-[var(--text-primary)]">
                {buildingInfo.name}
              </h1>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {busyRoomCount}/{buildingRooms.length} phòng có lớp/thi trong ngày · Tuần {week}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Day Navigation */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
            aria-label="Ngày trước"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] active:scale-95"
          >
            <CaretLeft size={18} aria-hidden="true" />
          </button>
          <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
            <CalendarBlank size={16} aria-hidden="true" />
            {dateLabel}
          </div>
          <div className="flex items-center gap-1.5">
            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(new Date())}
                className="rounded-full bg-[var(--accent-tint)] px-2.5 py-1 text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
              >
                Hôm nay
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, 1))}
              aria-label="Ngày sau"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] active:scale-95"
            >
              <CaretRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day) => {
            const active = day.toDateString() === selectedDate.toDateString();
            const isTodayCell = day.toDateString() === new Date().toDateString();
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1 py-1 text-xs font-bold ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : isTodayCell
                      ? "border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)]"
                }`}
              >
                <span>{DAY_SHORT[day.getDay()]}</span>
                <span className="font-mono text-[10px] opacity-80">{formatShortDate(day)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Room Timetable Grid */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_32px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Thời khóa biểu theo phòng
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Khối màu là buổi có lớp/thi, rộng theo giờ thực tế
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {floors.map((floor) => {
              const active = floor === selectedFloor;
              return (
                <button
                  key={floor}
                  type="button"
                  onClick={() => setSelectedFloor(floor)}
                  className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-bold transition-transform active:scale-[0.98] ${
                    active
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  {floor}
                </button>
              );
            })}
          </div>
        </div>

        {floorRooms.length === 0 ? (
          <div className="rounded-xl bg-[var(--surface-subtle)] p-4 text-center text-sm text-[var(--text-muted)]">
            Chưa có dữ liệu phòng cho tầng này.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <div className="min-w-[560px]">
              {/* Hour header */}
              <div className="grid grid-cols-[64px_1fr] border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  Phòng
                </div>
                <div className="relative h-7">
                  {visibleHours.map((h) => (
                    <span
                      key={h}
                      style={{ left: `${position(h * 60)}%` }}
                      className="absolute top-1/2 -translate-y-1/2 pl-1 font-mono text-[10px] font-semibold text-[var(--text-muted)]"
                    >
                      {h}h
                    </span>
                  ))}
                </div>
              </div>

              {/* Room rows */}
              {floorRooms.map((room) => {
                const blocks = roomBlocks.get(room.id) ?? [];
                const busyNow =
                  nowMin !== null && blocks.some((b) => b.start <= nowMin && b.end > nowMin);
                return (
                  <div
                    key={room.id}
                    className="grid grid-cols-[64px_1fr] items-stretch border-b border-[var(--border-subtle)] last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate("detail", { roomId: room.id })}
                      className="flex flex-col justify-center border-r border-[var(--border-subtle)] px-2 py-2 text-left active:bg-[var(--surface-subtle)]"
                    >
                      <span className="font-mono text-xs font-extrabold text-[var(--text-primary)]">
                        {room.id}
                      </span>
                      <span
                        className={`text-[10px] font-semibold ${
                          busyNow
                            ? "text-rose-600 dark:text-rose-400"
                            : blocks.length > 0
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {room.floor.replace("Tầng", "T")}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("detail", { roomId: room.id })}
                      aria-label={`Xem phòng ${room.id}`}
                      className="relative h-12 text-left active:bg-[var(--surface-subtle)]"
                      style={{
                        backgroundImage:
                          "linear-gradient(to right, var(--border-subtle) 1px, transparent 1px)",
                        backgroundSize: `${100 / Math.max(1, visibleHours.length)}% 100%`,
                      }}
                    >
                      {blocks.map((block, index) => {
                        if (block.end <= rangeStart || block.start >= rangeEnd) return null;
                        const left = Math.max(0, position(block.start));
                        const width = Math.max(2, position(block.end) - left);
                        return (
                          <span
                            key={`${block.start}-${index}`}
                            title={`${block.subject} · ${formatClock(block.start)}-${formatClock(block.end)}`}
                            className="absolute top-1 bottom-1 overflow-hidden rounded-md bg-[var(--accent)]/85 px-1.5 py-1 text-[10px] font-semibold leading-tight text-white"
                            style={{ left: `${left}%`, width: `${width}%` }}
                          >
                            <span className="line-clamp-2">{block.subject}</span>
                          </span>
                        );
                      })}
                      {nowMin !== null && nowMin >= rangeStart && nowMin <= rangeEnd && (
                        <span
                          className="absolute top-0 bottom-0 w-px bg-rose-500"
                          style={{ left: `${position(nowMin)}%` }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Insights */}
      <section className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Đông nhất
            </div>
            <div className="mt-0.5 font-mono text-sm font-extrabold text-rose-600 dark:text-rose-400">
              {busiestHour.hour}h–{busiestHour.hour + 1}h
            </div>
            <div className="text-xs text-[var(--text-muted)]">{busiestHour.count} phòng có lớp</div>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Dễ vào nhất
            </div>
            <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
              {quietHour.hour}h–{quietHour.hour + 1}h
            </div>
            <div className="text-xs text-[var(--text-muted)]">{quietHour.count} phòng có lớp</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] font-medium text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-4 rounded bg-[var(--accent)]/85" aria-hidden="true" /> Có
            lớp/thi
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-px bg-rose-500" aria-hidden="true" /> Hiện tại
          </span>
          <span className="inline-flex items-center gap-1">
            <Check size={12} weight="bold" className="text-emerald-600" aria-hidden="true" /> Trống
            cả ngày
          </span>
          <span className="inline-flex items-center gap-1">
            <Prohibit size={12} weight="bold" className="text-rose-600" aria-hidden="true" /> Đang
            có lớp
          </span>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
            aria-hidden="true"
          />
          <span>
            Dữ liệu từ thời khóa biểu HK 20261, chuyển trực tiếp từ TKB20261-FULL(Sheet1).csv. Một
            buổi được tính vào ngày khi đúng thứ và đúng tuần của học kỳ (tuần 1 bắt đầu 21/8/2026).
          </span>
        </div>
      </section>
    </motion.div>
  );
}
