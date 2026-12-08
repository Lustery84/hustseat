import {
  ArrowRight,
  Buildings,
  CalendarBlank,
  Check,
  Info,
  MapPin,
  PlugsConnected,
  Prohibit,
  ThermometerSimple,
  Users,
  Warning,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { BUILDING_INFO, TIME_SLOTS } from "@/data/rooms";
import type { Building, NavigateOptions, Room, Screen, SlotStatus } from "@/types/study";
import { formatVietnameseDate, getOccupancyStatus, getSlotStatusLabel } from "@/utils/format";

interface ScheduleScreenProps {
  rooms: Room[];
  building: Building;
  onChangeBuilding: (building: Building) => void;
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
}

export function ScheduleScreen({
  rooms,
  building,
  onChangeBuilding,
  onNavigate,
}: ScheduleScreenProps) {
  const reduceMotion = useReducedMotion();
  const visibleRooms = rooms.filter((r) => r.building === building);
  const floors = Array.from(new Set(visibleRooms.map((r) => r.floor)));

  const [selectedFloor, setSelectedFloor] = useState<string>(floors[0] ?? "");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  useEffect(() => {
    const nextFloors = Array.from(
      new Set(rooms.filter((r) => r.building === building).map((r) => r.floor)),
    );
    if (!nextFloors.includes(selectedFloor)) {
      setSelectedFloor(nextFloors[0] ?? "");
    }
    setSelectedZoneId(null);
  }, [building, rooms, selectedFloor]);

  const floorRooms = visibleRooms.filter((r) => r.floor === selectedFloor);
  const buildingInfo = BUILDING_INFO[building];
  const dateLabel = formatVietnameseDate();

  const totalPeople = visibleRooms.reduce((sum, r) => sum + r.people, 0);
  const totalCap = visibleRooms.reduce((sum, r) => sum + r.capacity, 0);
  const totalFree = Math.max(0, totalCap - totalPeople);

  const selectedZoneInfo = (() => {
    for (const room of floorRooms) {
      const zone = room.zones.find((z) => z.id === selectedZoneId);
      if (zone) return { room, zone };
    }
    return null;
  })();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="space-y-5"
    >
      {/* Dynamic Date & Building Switcher */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
          <CalendarBlank size={15} aria-hidden="true" />
          <span>{dateLabel}</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.04)]">
          {(["TQB", "B1", "C7"] as Building[]).map((item) => {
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
                {visibleRooms.length} phòng tự học · Còn {totalFree} chỗ trống
              </p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
            {totalPeople}/{totalCap}
          </span>
        </div>
      </section>

      {/* Interactive Floor & Zone Schematic Map */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_32px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Sơ đồ tầng & Dãy ngồi
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Chạm vào từng dãy để xem ổ điện và chỗ trống
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {floors.map((floor) => {
              const active = floor === selectedFloor;
              return (
                <button
                  key={floor}
                  type="button"
                  onClick={() => {
                    setSelectedFloor(floor);
                    setSelectedZoneId(null);
                  }}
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

        {/* Spatial Floor Schematic */}
        <div className="space-y-3 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
          {floorRooms.map((room) => (
            <div key={room.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                  <MapPin
                    size={14}
                    className="text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                    aria-hidden="true"
                  />
                  <span>
                    {room.id} · {room.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("detail", { roomId: room.id })}
                  className="text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)] hover:underline"
                >
                  Chi tiết
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {room.zones.map((zone) => {
                  const zoneStat = getOccupancyStatus(zone.occupied, zone.seats);
                  const isSelected = selectedZoneId === zone.id;
                  const tone =
                    zoneStat.status === "free"
                      ? "border-emerald-300/80 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200"
                      : zoneStat.status === "limited"
                        ? "border-amber-300/80 bg-amber-50/90 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200"
                        : "border-rose-300/80 bg-rose-50/90 text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200";

                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedZoneId(isSelected ? null : zone.id)}
                      className={`flex min-h-[76px] flex-col justify-between rounded-xl border p-2.5 text-left transition-transform active:scale-[0.98] ${tone} ${
                        isSelected ? "ring-2 ring-[var(--accent)] ring-offset-1" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-extrabold">{zone.label}</span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold">
                          <PlugsConnected size={12} aria-hidden="true" />
                          {zone.sockets}
                        </span>
                      </div>
                      <div className="font-mono text-xs font-bold tabular-nums">
                        {zoneStat.freeSeats} trống
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Selected Zone Preview Callout */}
        {selectedZoneInfo && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-tint)] p-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
                {selectedZoneInfo.room.id} · {selectedZoneInfo.zone.label}
              </div>
              <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                {selectedZoneInfo.zone.location}
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                {selectedZoneInfo.zone.sockets} ổ cắm · {selectedZoneInfo.zone.quietLevel}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate("detail", {
                  roomId: selectedZoneInfo.room.id,
                  zoneId: selectedZoneInfo.zone.id,
                })
              }
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap active:scale-[0.98]"
            >
              Mở phòng
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* 6-Slot Interactive Timeline */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Lịch trống hôm nay
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Check
                size={13}
                weight="bold"
                className="text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              Trống
            </span>
            <span className="inline-flex items-center gap-1">
              <Warning
                size={13}
                weight="bold"
                className="text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              Sắp đầy
            </span>
            <span className="inline-flex items-center gap-1">
              <Prohibit
                size={13}
                weight="bold"
                className="text-rose-600 dark:text-rose-400"
                aria-hidden="true"
              />
              Kín chỗ
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {visibleRooms.map((room) => (
            <article
              key={room.id}
              className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)]"
            >
              <button
                type="button"
                onClick={() => onNavigate("detail", { roomId: room.id })}
                className="flex w-full items-center justify-between gap-3 text-left active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-muted)]">
                    {room.id} · {room.floor}
                  </div>
                  <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                    {room.name}
                  </h3>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                  <Users size={13} aria-hidden="true" />
                  {room.people}/{room.capacity}
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-primary)]">
                  <PlugsConnected size={13} aria-hidden="true" />
                  {room.sockets} ổ cắm
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-primary)]">
                  <ThermometerSimple size={13} aria-hidden="true" />
                  {room.temp}°C
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-primary)]">
                  {room.noise}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TIME_SLOTS.map((slot) => {
                  const status: SlotStatus = room.slots[slot];
                  const cellClass =
                    status === "free"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : status === "limited"
                        ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                        : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300";

                  return (
                    <button
                      key={slot}
                      type="button"
                      aria-label={`${room.name} khung ${slot}: ${getSlotStatusLabel(status)}`}
                      onClick={() =>
                        onNavigate("detail", {
                          roomId: room.id,
                          selectedSlot: slot,
                        })
                      }
                      className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 transition-transform active:scale-[0.97] ${cellClass}`}
                    >
                      <span className="font-mono text-xs font-bold tabular-nums">{slot}</span>
                      {status === "free" ? (
                        <Check size={14} weight="bold" aria-hidden="true" />
                      ) : status === "limited" ? (
                        <Warning size={14} weight="bold" aria-hidden="true" />
                      ) : (
                        <Prohibit size={14} weight="bold" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </article>
          ))}
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
            aria-hidden="true"
          />
          <span>
            Lịch trống kết hợp thời khóa biểu giảng đường và số người đang ngồi do sinh viên cập
            nhật theo thời gian thực.
          </span>
        </div>
      </section>
    </motion.div>
  );
}
