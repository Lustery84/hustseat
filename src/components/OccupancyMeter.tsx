import { getOccupancyStatus } from "@/utils/format";

interface OccupancyMeterProps {
  people: number;
  capacity: number;
  compact?: boolean;
  showBadge?: boolean;
}

export function OccupancyMeter({
  people,
  capacity,
  compact = false,
  showBadge = true,
}: OccupancyMeterProps) {
  const { percent, freeSeats, status, label } = getOccupancyStatus(people, capacity);

  const badgeClass =
    status === "free"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25"
      : status === "limited"
        ? "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25"
        : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25";

  const barClass =
    status === "free"
      ? "bg-emerald-600 dark:bg-emerald-400"
      : status === "limited"
        ? "bg-amber-500 dark:bg-amber-400"
        : "bg-rose-600 dark:bg-rose-400";

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {showBadge && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
            >
              {label}
            </span>
          )}
          <span className="text-xs font-medium whitespace-nowrap text-[var(--text-muted)]">
            Còn <strong className="font-mono text-[var(--text-primary)]">{freeSeats}</strong> chỗ
          </span>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-[var(--text-primary)] shrink-0">
          {compact ? `${people}/${capacity}` : `${people}/${capacity} (${percent}%)`}
        </span>
      </div>
      <div
        className={`w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] ${compact ? "h-1.5" : "h-2"}`}
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
