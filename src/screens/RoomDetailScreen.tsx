import {
  ArrowRight,
  CalendarBlank,
  Check,
  Clock,
  Compass,
  Heart,
  MapPin,
  Prohibit,
  Star,
  Timer,
  Users,
  Warning,
  WarningCircle,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { OccupancyMeter } from "@/components/OccupancyMeter";
import { RoomPhoto } from "@/components/RoomPhoto";
import { SLOT_PERIODS } from "@/types/study";
import { formatClock, getLastUpdatedLabel } from "@/utils/format";
import { DAY_LABELS, getCurrentSession, getNextSessionStart } from "@/utils/timetable";
import type {
  ActiveSession,
  NavigateOptions,
  ReviewItem,
  Room,
  Screen,
  SlotStatus,
  TimeSlot,
} from "@/types/study";
import {
  formatRelativeMinutes,
  getOccupancyStatus,
  getOpenHoursStatus,
  getSlotStatusLabel,
} from "@/utils/format";

interface RoomDetailScreenProps {
  room: Room;
  reviews: ReviewItem[];
  initialSlot?: TimeSlot;
  selectedZoneId: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onSelectZone: (zoneId: string) => void;
  onNavigate: (to: Screen, options?: NavigateOptions) => void;
  onOpenReview: () => void;
}

export function RoomDetailScreen({
  room,
  reviews,
  initialSlot,
  selectedZoneId,
  isFavorite,
  onToggleFavorite,
  onSelectZone,
  onNavigate,
  onOpenReview,
}: RoomDetailScreenProps) {
  const reduceMotion = useReducedMotion();
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot>(initialSlot ?? SLOT_PERIODS[0].key);
  useEffect(() => {
    if (initialSlot) {
      setSelectedSlot(initialSlot);
    }
  }, [initialSlot]);

  const issueAlerts = reviews.filter((item) => item.isIssueAlert);
  const ratedReviews = reviews.filter((item) => item.rating > 0);
  const avgRating =
    ratedReviews.length > 0
      ? (ratedReviews.reduce((sum, r) => sum + r.rating, 0) / ratedReviews.length).toFixed(1)
      : null;

  const openStatus = getOpenHoursStatus(room.openHours);
  const currentSession = getCurrentSession(room.id);
  const nextStart = getNextSessionStart(room.id);
  const nextSessionLabel = (() => {
    if (nextStart === null) return null;
    const next = new Date(nextStart);
    const now = new Date();
    const time = `${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}`;
    return next.toDateString() === now.toDateString()
      ? `hôm nay ${time}`
      : `${DAY_LABELS[next.getDay()]} ${time}`;
  })();
  const report = room.crowdReport;
  const reportExpired = report ? Date.now() >= report.expiresAt : false;
  const reportLabel = report && !reportExpired ? getLastUpdatedLabel(report.updatedAt) : null;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="space-y-5"
    >
      {/* Clean Hero Photo (Zero Overlays) + Structured Header */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[0_14px_34px_rgba(15,23,42,0.06)]">
        <RoomPhoto src={room.image ?? ""} alt={room.name} className="aspect-video w-full" />

        <div className="space-y-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--text-muted)]">
                {room.id} · {room.floor}
              </div>
              <h1 className="mt-0.5 text-xl font-extrabold leading-snug tracking-tight text-[var(--text-primary)]">
                {room.name}
              </h1>
            </div>
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={isFavorite ? "Bỏ lưu phòng quen" : "Lưu vào phòng quen"}
              aria-pressed={isFavorite}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                isFavorite
                  ? "border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
              }`}
            >
              <Heart size={18} weight={isFavorite ? "fill" : "regular"} aria-hidden="true" />
            </button>
          </div>

          {room.people !== undefined ? (
            <OccupancyMeter people={room.people} capacity={room.capacity} />
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-xs">
              <span className="font-semibold text-[var(--text-muted)]">Sức chứa theo TKB</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {room.capacity} chỗ
              </span>
            </div>
          )}

          {/* Concise Amenities + Open Hours & Wayfinding */}
          <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                {[
                  room.sockets !== undefined ? `${room.sockets} ổ cắm` : null,
                  room.temp !== undefined ? `${room.temp}°C` : null,
                  room.noise,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span
                className={`shrink-0 font-bold ${
                  !openStatus.isOpen
                    ? "text-rose-700 dark:text-rose-300"
                    : openStatus.closingSoon
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {openStatus.label}
              </span>
            </div>
            <div className="flex items-start gap-1.5 text-[var(--text-muted)]">
              <Compass size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{room.wayfinding}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live class status from the timetable */}
      <section
        aria-label="Trạng thái phòng theo thời khóa biểu"
        className={`rounded-2xl border p-4 ${
          currentSession
            ? "border-rose-300/80 bg-rose-50 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-100"
            : "border-emerald-300/80 bg-emerald-50 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-100"
        }`}
      >
        <div className="flex items-start gap-2.5">
          {currentSession ? (
            <Prohibit
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
          ) : (
            <Check
              size={20}
              weight="bold"
              className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          )}
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold">
              {currentSession ? "Đang có lớp học" : "Hiện đang trống, có thể vào ngồi"}
            </h2>
            <p className="text-sm leading-snug">
              {currentSession
                ? `${currentSession.subject} · đến ${formatClock(currentSession.end)}`
                : nextSessionLabel
                  ? `Lớp kế tiếp bắt đầu ${nextSessionLabel}.`
                  : "Không có lớp nào trong 7 ngày tới."}
            </p>
            {reportLabel && (
              <p
                className={`text-xs font-semibold ${
                  reportLabel.stale ? "text-amber-700 dark:text-amber-300" : "opacity-80"
                }`}
              >
                Mật độ do sinh viên báo: {reportLabel.label}
                {reportLabel.stale ? " · có thể đã cũ" : ""}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Active Issue Alerts from Flow 6 */}
      {issueAlerts.length > 0 && (
        <section
          aria-label="Cảnh báo sự cố từ sinh viên"
          className="rounded-2xl border border-amber-300/80 bg-amber-50 p-4 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-100"
        >
          <div className="flex items-start gap-2.5">
            <WarningCircle
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="text-sm font-bold">
                Lưu ý thiết bị mới cập nhật ({issueAlerts.length})
              </h2>
              <p className="text-sm leading-snug">
                {issueAlerts[0].tags.join(", ")}:{" "}
                {issueAlerts[0].comment || "Có báo cáo sự cố tại phòng."}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Time-Slot Forecast Selector */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Dự báo khung giờ hôm nay
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Chạm vào từng giờ để xem chi tiết</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("schedule", { building: room.building })}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
          >
            <CalendarBlank size={14} aria-hidden="true" />
            Xem lịch tòa
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SLOT_PERIODS.map((period) => {
            const slot = period.key;
            const status = room.slots[slot];
            const isSelected = selectedSlot === slot;
            const statusTone =
              status === "free"
                ? "text-emerald-700 dark:text-emerald-300"
                : status === "limited"
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-rose-700 dark:text-rose-300";

            return (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                aria-pressed={isSelected}
                aria-label={period.label}
                title={period.label}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-1.5 transition-transform active:scale-[0.98] ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent-tint)] ring-1 ring-[var(--accent)]"
                    : status === "busy"
                      ? "border-rose-300/70 bg-rose-50 dark:border-rose-500/35 dark:bg-rose-500/15"
                      : status === "limited"
                        ? "border-amber-300/70 bg-amber-50 dark:border-amber-500/35 dark:bg-amber-500/15"
                        : "border-emerald-300/70 bg-emerald-50 dark:border-emerald-500/35 dark:bg-emerald-500/15"
                }`}
              >
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                  {period.shortLabel}
                </span>
                <span className="font-mono text-[10px] font-medium text-[var(--text-muted)]">
                  {Math.floor(period.start / 60)}h–
                  {Math.floor(period.end / 60)}h
                  {period.end % 60 ? String(period.end % 60).padStart(2, "0") : ""}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${statusTone}`}
                >
                  {status === "free" ? (
                    <Check size={12} weight="bold" aria-hidden="true" />
                  ) : status === "limited" ? (
                    <Warning size={12} weight="bold" aria-hidden="true" />
                  ) : (
                    <Prohibit size={12} weight="bold" aria-hidden="true" />
                  )}
                  {getSlotStatusLabel(status)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Per-Room Interactive Zone Selector */}
      {room.zones && room.zones.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Chọn khu vực ngồi ({room.zones.length} dãy)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Chạm trên sơ đồ hoặc danh sách bên dưới trước khi điểm danh
            </p>
          </div>

          {/* Unified Spatial Mini-Map + Selected Zone Summary */}
          <div className="rounded-xl bg-[var(--surface-subtle)] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
              <span>Cửa sổ</span>
              <span>Tường ổ cắm</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {room.zones.map((zone) => {
                const isSelected = zone.id === selectedZoneId;
                const stat = getOccupancyStatus(zone.occupied, zone.seats);
                const toneClass =
                  stat.status === "free"
                    ? "border-emerald-500/35 bg-[var(--surface-card)] text-emerald-700 dark:text-emerald-300"
                    : stat.status === "limited"
                      ? "border-amber-500/35 bg-[var(--surface-card)] text-amber-700 dark:text-amber-300"
                      : "border-rose-500/35 bg-[var(--surface-card)] text-rose-700 dark:text-rose-300";
                return (
                  <button
                    key={`map-${zone.id}`}
                    type="button"
                    onClick={() => onSelectZone(zone.id)}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2.5 text-center transition-transform active:scale-[0.97] ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm"
                        : toneClass
                    }`}
                  >
                    <span className="font-mono text-xs font-extrabold">{zone.label}</span>
                    <span className="font-mono text-[11px] font-semibold">
                      còn {stat.freeSeats}/{zone.seats}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 text-[11px] font-medium text-[var(--text-muted)]">Cửa ra vào</div>
          </div>

          {(() => {
            const activeZone = room.zones.find((z) => z.id === selectedZoneId) ?? room.zones[0];
            if (!activeZone) return null;
            const zoneStat = getOccupancyStatus(activeZone.occupied, activeZone.seats);
            return (
              <div className="flex items-center justify-between gap-3 px-1 text-xs">
                <span className="truncate font-medium text-[var(--text-muted)]">
                  <strong className="text-[var(--text-primary)]">{activeZone.label}</strong> ·{" "}
                  {activeZone.location}
                </span>
                <span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {zoneStat.freeSeats} trống · {activeZone.sockets} ổ
                </span>
              </div>
            );
          })()}
        </section>
      )}

      {/* Community Reviews & Reports */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Đánh giá từ sinh viên
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {avgRating ? `Trung bình ${avgRating}/5 sao` : "Chưa có chấm điểm sao"} ·{" "}
              {reviews.length} phản hồi
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenReview}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3 py-1.5 text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)] whitespace-nowrap active:scale-[0.98]"
          >
            <Star size={14} weight="fill" aria-hidden="true" />
            Viết phản hồi
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="rounded-xl bg-[var(--surface-subtle)] p-4 text-center text-sm text-[var(--text-muted)]">
            Chưa có nhận xét nào cho phòng này. Hãy là người đầu tiên chia sẻ tình trạng phòng.
          </div>
        ) : (
          <div className="space-y-2.5">
            {reviews.slice(0, 4).map((review) => (
              <article
                key={review.id}
                className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {review.author}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {formatRelativeMinutes(review.createdAt)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {review.mode === "issue" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                      <WarningCircle size={12} weight="fill" aria-hidden="true" />
                      Báo cáo sự cố
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-card)] px-2 py-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
                      <Star size={12} weight="fill" aria-hidden="true" />
                      {review.rating}/5
                    </span>
                  )}

                  {review.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {review.comment && (
                  <p className="text-sm leading-snug text-[var(--text-primary)]">
                    {review.comment}
                  </p>
                )}

                {review.imageUrl && (
                  <img
                    src={review.imageUrl}
                    alt={review.imageName ?? "Ảnh thực tế phòng học"}
                    className="h-28 w-full rounded-lg object-cover"
                  />
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}

interface RoomDetailFooterProps {
  room: Room;
  selectedZoneId: string;
  activeSession: ActiveSession | null;
  inUse: boolean;
  currentStatus: SlotStatus | null;
  onCheckIn: (roomId: string, zoneId: string) => void;
  onGoSession: () => void;
}

export function RoomDetailFooter({
  room,
  selectedZoneId,
  activeSession,
  inUse,
  currentStatus,
  onCheckIn,
  onGoSession,
}: RoomDetailFooterProps) {
  const isCurrentRoomActive = activeSession?.roomId === room.id;
  const selectedZone = room.zones?.find((z) => z.id === selectedZoneId) ?? room.zones?.[0];
  const isSwitching = activeSession !== null && activeSession.roomId !== room.id;

  return (
    <div className="frosted-dock sticky bottom-0 z-30 border-t border-[var(--border-subtle)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
      {isCurrentRoomActive ? (
        <button
          type="button"
          onClick={onGoSession}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(5,150,105,0.28)] transition-transform hover:bg-emerald-700 active:scale-[0.98]"
        >
          <Timer size={18} weight="fill" aria-hidden="true" />
          Xem phiên đang ngồi
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin size={13} aria-hidden="true" />
              Khu vực:{" "}
              <strong className="text-[var(--text-primary)]">
                {selectedZone?.label ?? "Toàn phòng"}
              </strong>
            </span>
            {isSwitching && (
              <span className="shrink-0 font-semibold text-amber-700 dark:text-amber-300">
                Sẽ kết thúc phiên {activeSession.roomId}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onCheckIn(room.id, selectedZone?.id ?? "")}
            disabled={inUse}
            className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-[0_12px_24px_rgba(185,28,28,0.26)] transition-transform active:scale-[0.98] ${
              inUse
                ? "cursor-not-allowed bg-[var(--surface-subtle)] text-[var(--text-muted)] shadow-none"
                : "bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
            }`}
          >
            {inUse ? (
              <>
                <Clock size={18} aria-hidden="true" />
                Phòng đang có lớp học
              </>
            ) : currentStatus === "busy" ? (
              <>
                <Warning size={18} aria-hidden="true" />
                Khung giờ này TKB đã xếp lớp
              </>
            ) : (
              <>
                <Users size={18} weight="fill" aria-hidden="true" />
                Tôi đang ngồi đây
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
