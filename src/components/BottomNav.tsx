import { Buildings, House, MagnifyingGlass, Timer } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import type { ActiveSession, Screen } from "@/types/study";

interface BottomNavProps {
  active: Screen;
  activeSession: ActiveSession | null;
  onNavigate: (screen: Screen) => void;
}

const NAV_ITEMS: {
  id: Screen;
  label: string;
  icon: typeof House;
}[] = [
  { id: "home", label: "Trang chủ", icon: House },
  { id: "list", label: "Tìm phòng", icon: MagnifyingGlass },
  { id: "schedule", label: "Sơ đồ tòa", icon: Buildings },
  { id: "session", label: "Phiên học", icon: Timer },
];

export function BottomNav({ active, activeSession, onNavigate }: BottomNavProps) {
  const reduceMotion = useReducedMotion();

  const elapsedMinutes = activeSession ? Math.floor(activeSession.seconds / 60) : 0;

  return (
    <nav
      aria-label="Điều hướng chính"
      className="frosted-dock sticky bottom-0 z-30 mt-auto border-t border-[var(--border-subtle)] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5"
    >
      <div className="grid grid-cols-4 gap-1">
        {NAV_ITEMS.map(({ id, label, icon: IconComponent }) => {
          const isActive = active === id;
          const isLiveSessionTab = id === "session" && activeSession !== null;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 transition-transform active:scale-[0.98] ${
                isActive
                  ? "text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={reduceMotion ? undefined : "bottom-nav-pill"}
                  transition={
                    reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }
                  }
                  className="absolute inset-0 rounded-xl bg-[var(--accent-tint)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 inline-flex items-center justify-center">
                <IconComponent
                  size={21}
                  weight={isActive ? "fill" : "regular"}
                  aria-hidden="true"
                />
                {isLiveSessionTab && (
                  <span
                    className="absolute -right-2.5 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[12px] leading-none font-bold text-white"
                    title="Phiên học đang chạy"
                  >
                    {elapsedMinutes > 0 ? `${elapsedMinutes}p` : "ON"}
                  </span>
                )}
              </span>
              <span className="relative z-10 text-xs font-semibold leading-tight tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
