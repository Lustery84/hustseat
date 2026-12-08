import {
  ArrowRight,
  Clock,
  Info,
  MagnifyingGlass,
  MapPin,
  PlugsConnected,
  SignOut,
  SpeakerSimpleHigh,
  Star,
  ThermometerSimple,
  Timer,
  Users,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { OccupancyMeter } from "@/components/OccupancyMeter";
import type {
  ActiveSession,
  CrowdPulse,
  NavigateOptions,
  PomodoroMode,
  Room,
  Screen,
  StudyHistoryItem,
} from "@/types/study";
import { formatClockTime, formatDuration } from "@/utils/format";

interface SessionScreenProps {
  activeSession: ActiveSession | null;
  studyHistory: StudyHistoryItem[];
  rooms: Room[];
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
  onCrowdPulse: (roomId: string, pulse: CrowdPulse) => void;
  onUpdateSession: (patch: Partial<Pick<ActiveSession, "goal" | "pomodoroMode">>) => void;
  onOpenReview: () => void;
  onEndSession: () => void;
}

const TIMER_MODES: { id: PomodoroMode; label: string }[] = [
  { id: "stopwatch", label: "Đếm xuôi" },
  { id: "pomo25", label: "Pomo 25/5" },
  { id: "pomo50", label: "Focus 50/10" },
];

function getPomodoroState(seconds: number, mode: PomodoroMode) {
  if (mode === "stopwatch") {
    return {
      display: formatDuration(seconds),
      phaseLabel: "Thời gian đã ngồi",
      progressPercent: null as number | null,
    };
  }
  const focusSecs = mode === "pomo25" ? 25 * 60 : 50 * 60;
  const breakSecs = mode === "pomo25" ? 5 * 60 : 10 * 60;
  const cycle = focusSecs + breakSecs;
  const pos = seconds % cycle;
  const cycleIndex = Math.floor(seconds / cycle) + 1;
  const isBreak = pos >= focusSecs;
  const remaining = isBreak ? cycle - pos : focusSecs - pos;
  const totalPhase = isBreak ? breakSecs : focusSecs;
  const progressPercent = Math.min(100, Math.round(((totalPhase - remaining) / totalPhase) * 100));

  return {
    display: formatDuration(remaining),
    phaseLabel: isBreak
      ? `Nghỉ ngắn · Chu kỳ #${cycleIndex}`
      : `Tập trung · Chu kỳ #${cycleIndex}`,
    progressPercent,
  };
}

function StudyHistoryCard({
  studyHistory,
  onNavigate,
}: {
  studyHistory: StudyHistoryItem[];
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
}) {
  if (studyHistory.length === 0) return null;
  const totalMinutes = Math.round(
    studyHistory.reduce((sum, item) => sum + item.durationSeconds, 0) / 60,
  );

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">Lịch sử ngồi học gần đây</h2>
        <span className="font-mono text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
          Tổng {totalMinutes} phút
        </span>
      </div>
      <div className="space-y-2">
        {studyHistory.slice(0, 5).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate("detail", { roomId: item.roomId })}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[var(--text-primary)]">
                {item.roomId} · {item.zoneLabel}
              </div>
              <div className="truncate text-[11px] text-[var(--text-muted)]">
                {item.goal ? `Mục tiêu: ${item.goal}` : item.roomName}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-mono text-xs font-bold text-[var(--text-primary)]">
                {formatDuration(item.durationSeconds)}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {formatClockTime(item.startedAt)}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

const PULSE_OPTIONS: { id: CrowdPulse; label: string }[] = [
  { id: "thoang", label: "Phòng thoáng" },
  { id: "dong", label: "Đang đông dần" },
  { id: "het", label: "Sắp hết chỗ" },
];

export function SessionScreen({
  activeSession,
  studyHistory,
  rooms,
  onNavigate,
  onCrowdPulse,
  onUpdateSession,
  onOpenReview,
  onEndSession,
}: SessionScreenProps) {
  const reduceMotion = useReducedMotion();

  const room = activeSession
    ? (rooms.find((item) => item.id === activeSession.roomId) ?? null)
    : null;

  if (!activeSession || !room) {
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        className="space-y-4"
      >
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-6 py-12 text-center shadow-[0_14px_34px_rgba(15,23,42,0.05)]">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
            <Timer size={28} weight="duotone" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-extrabold text-[var(--text-primary)]">
            Bạn chưa bắt đầu phiên ngồi học
          </h1>
          <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-[var(--text-muted)]">
            Chọn một phòng tự học và nhấn Tôi đang ngồi đây để theo dõi thời gian và giúp sinh viên
            khác biết chỗ trống thực tế.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("list")}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_22px_rgba(185,28,28,0.24)] transition-transform hover:bg-[var(--accent-hover)] active:scale-[0.98]"
          >
            <MagnifyingGlass size={17} aria-hidden="true" />
            Tìm phòng ngay
          </button>
        </div>

        <StudyHistoryCard studyHistory={studyHistory} onNavigate={onNavigate} />
      </motion.div>
    );
  }

  const zone = room.zones.find((z) => z.id === activeSession.zoneId) ?? room.zones[0];
  const startedTime = formatClockTime(activeSession.startedAt);
  const timerMode: PomodoroMode = activeSession.pomodoroMode ?? "stopwatch";
  const pomo = getPomodoroState(activeSession.seconds, timerMode);
  const currentPulse = activeSession.crowdPulse ?? room.crowdPulse;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="space-y-4"
    >
      {/* Active Focus Timer Card */}
      <section className="space-y-4 rounded-2xl border border-[var(--accent-border)] bg-[var(--surface-card)] p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-tint)] px-2.5 py-1 text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              Đang ngồi học
            </div>
            <h1 className="mt-2 truncate text-xl font-extrabold text-[var(--text-primary)]">
              {room.name}
            </h1>
            <div className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
              {room.id} · {room.floor}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("detail", { roomId: room.id })}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] whitespace-nowrap active:scale-[0.98]"
          >
            Xem phòng
          </button>
        </div>

        {/* Timer Mode Switcher + Live Monospace Timer */}
        <div className="space-y-3 rounded-2xl bg-[var(--surface-subtle)] p-4 text-center">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-card)] p-1">
            {TIMER_MODES.map((m) => {
              const active = timerMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSession({ pomodoroMode: m.id })}
                  className={`min-h-[34px] rounded-lg px-2 py-1 text-xs font-bold transition-colors ${
                    active
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-semibold text-[var(--text-muted)]">{pomo.phaseLabel}</div>
          <div
            aria-live="off"
            className="font-mono text-4xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]"
          >
            {pomo.display}
          </div>

          {pomo.progressPercent !== null && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-card)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all"
                style={{ width: `${pomo.progressPercent}%` }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} aria-hidden="true" />
              Bắt đầu lúc {startedTime} hôm nay
            </span>
            {zone && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-card)] px-2.5 py-0.5 font-semibold text-[var(--text-primary)]">
                <MapPin
                  size={13}
                  className="text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                  aria-hidden="true"
                />
                {zone.label}
              </span>
            )}
          </div>
        </div>

        {/* Quick Study Goal */}
        <div className="space-y-1.5">
          <label
            htmlFor="session-goal"
            className="block text-xs font-semibold text-[var(--text-muted)]"
          >
            Mục tiêu buổi học
          </label>
          <input
            id="session-goal"
            type="text"
            value={activeSession.goal ?? ""}
            onChange={(event) => onUpdateSession({ goal: event.target.value })}
            placeholder="Ví dụ: Ôn Giải tích 2, làm Lab IT2140..."
            className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        {/* Live Occupancy */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Users size={14} aria-hidden="true" />
              Mật độ hiện tại (đã tính bạn)
            </span>
          </div>
          <OccupancyMeter people={room.people} capacity={room.capacity} />
        </div>

        {/* 3 Metrics */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-xl bg-[var(--surface-subtle)] px-2.5 py-2 text-center">
            <PlugsConnected
              size={16}
              className="mx-auto text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
              aria-hidden="true"
            />
            <div className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
              {room.sockets} ổ
            </div>
          </div>
          <div className="rounded-xl bg-[var(--surface-subtle)] px-2.5 py-2 text-center">
            <ThermometerSimple
              size={16}
              className="mx-auto text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
              aria-hidden="true"
            />
            <div className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
              {room.temp}°C
            </div>
          </div>
          <div className="rounded-xl bg-[var(--surface-subtle)] px-2.5 py-2 text-center">
            <SpeakerSimpleHigh
              size={16}
              className="mx-auto text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
              aria-hidden="true"
            />
            <div className="mt-1 truncate text-xs font-bold text-[var(--text-primary)]">
              {room.noise}
            </div>
          </div>
        </div>
      </section>

      {/* 1-Tap Crowd Pulse Update */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Cập nhật nhanh độ đông</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Chạm một lần để báo mật độ thực tế quanh chỗ bạn ngồi
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {PULSE_OPTIONS.map((option) => {
            const active = currentPulse === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => onCrowdPulse(room.id, option.id)}
                className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-bold transition-transform active:scale-[0.98] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Review / Report Link */}
      <button
        type="button"
        onClick={onOpenReview}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-left shadow-[0_12px_30px_rgba(15,23,42,0.04)] transition-transform active:scale-[0.98]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
            <Star size={20} weight="fill" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--text-primary)]">
              Đánh giá / Báo cáo phòng
            </div>
            <div className="truncate text-xs text-[var(--text-muted)]">
              Chia sẻ tình trạng ổ điện, điều hòa và độ ồn
            </div>
          </div>
        </div>
        <ArrowRight size={18} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
      </button>

      {/* Info & Checkout CTA */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
        <Info
          size={16}
          className="mt-0.5 shrink-0 text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
          aria-hidden="true"
        />
        <span>
          Bạn vẫn có thể chuyển sang các tab khác để xem phòng hoặc sơ đồ tòa mà không mất phiên
          đang chạy.
        </span>
      </div>

      <button
        type="button"
        onClick={onEndSession}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent)] px-4 py-3 text-sm font-bold text-white shadow-[0_12px_24px_rgba(185,28,28,0.22)] transition-transform hover:bg-[var(--accent-hover)] active:scale-[0.98]"
      >
        <SignOut size={18} aria-hidden="true" />
        Rời phòng / Kết thúc phiên
      </button>

      <StudyHistoryCard studyHistory={studyHistory} onNavigate={onNavigate} />
    </motion.div>
  );
}
