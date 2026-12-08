import { ArrowLeft, Bell, CheckCircle, Checks, Moon, Sun, X } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Logo } from "@/components/Logo";
import type { ActiveSession, NotificationItem, Screen, ThemeMode } from "@/types/study";

interface AppShellProps {
  screen: Screen;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  showBottomNav?: boolean;
  activeSession: ActiveSession | null;
  onNavigate: (screen: Screen) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  notificationOpen: boolean;
  onToggleNotifications: (open: boolean) => void;
  onSelectNotification: (item: NotificationItem) => void;
  onMarkAllRead: () => void;
  toast: string;
  onDismissToast: () => void;
  stickyFooter?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  screen,
  title,
  subtitle,
  onBack,
  showBottomNav = true,
  activeSession,
  onNavigate,
  theme,
  onToggleTheme,
  notifications,
  notificationOpen,
  onToggleNotifications,
  onSelectNotification,
  onMarkAllRead,
  toast,
  onDismissToast,
  stickyFooter,
  children,
}: AppShellProps) {
  const reduceMotion = useReducedMotion();
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--canvas-bg)] text-[var(--text-primary)]">
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-[var(--shell-bg)] sm:border-x sm:border-[var(--border-subtle)] sm:shadow-[0_24px_64px_rgba(15,23,42,0.08)] dark:sm:shadow-[0_24px_64px_rgba(0,0,0,0.45)]">
        {/* Sticky Top Header */}
        <header className="frosted-dock sticky top-0 z-30 flex min-h-[60px] items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Quay lại"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-transform hover:bg-[var(--surface-subtle)] active:scale-[0.98]"
              >
                <ArrowLeft size={20} weight="regular" aria-hidden="true" />
              </button>
            ) : (
              <Logo size={38} />
            )}

            <div className="min-w-0">
              <div className="truncate text-base font-bold tracking-tight text-[var(--text-primary)]">
                {title ?? "HUST SeatFinder"}
              </div>
              {subtitle ? (
                <div className="truncate text-xs font-medium text-[var(--text-muted)]">
                  {subtitle}
                </div>
              ) : (
                <div className="truncate text-xs font-medium text-[var(--text-muted)]">
                  Đại học Bách Khoa Hà Nội
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
              }
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-transform hover:bg-[var(--surface-subtle)] active:scale-[0.98]"
            >
              {theme === "dark" ? (
                <Sun size={20} weight="regular" aria-hidden="true" />
              ) : (
                <Moon size={20} weight="regular" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleNotifications(!notificationOpen)}
              aria-label={`Thông báo (${unreadCount} chưa đọc)`}
              aria-expanded={notificationOpen}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-transform hover:bg-[var(--surface-subtle)] active:scale-[0.98]"
            >
              <Bell size={20} weight={unreadCount > 0 ? "fill" : "regular"} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[12px] leading-none font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 pb-6 pt-4">{children}</main>

        {/* Sticky Sub-screen Footer CTA (Detail / Review) */}
        {stickyFooter}

        {/* Bottom Dock Navigation */}
        {showBottomNav && (
          <BottomNav active={screen} activeSession={activeSession} onNavigate={onNavigate} />
        )}

        {/* Notification Sheet */}
        <AnimatePresence>
          {notificationOpen && (
            <motion.div
              key="notification-backdrop"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
              className="fixed inset-0 z-40 flex items-start justify-center bg-slate-950/40 px-3 pt-16 backdrop-blur-[2px]"
              onClick={() => onToggleNotifications(false)}
            >
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-label="Thông báo phòng học"
                initial={reduceMotion ? false : { opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: reduceMotion ? 0 : 0.2 }}
                className="w-full max-w-[456px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_24px_48px_rgba(15,23,42,0.18)]"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      Thông báo trực tiếp
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Cập nhật chỗ trống và sự cố từ sinh viên
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:opacity-90 active:scale-[0.98]"
                      >
                        <Checks size={15} aria-hidden="true" />
                        Đọc hết
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleNotifications(false)}
                      aria-label="Đóng thông báo"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] active:scale-[0.98]"
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectNotification(item)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors active:scale-[0.99] ${
                        item.unread
                          ? "border-[var(--accent-border)] bg-[var(--accent-tint)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                        <span className="shrink-0 text-xs font-medium text-[var(--text-muted)]">
                          {item.timeLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-snug text-[var(--text-muted)]">
                        {item.body}
                      </p>
                    </button>
                  ))}
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Transient Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key="app-toast"
              role="status"
              aria-live="polite"
              initial={reduceMotion ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="pointer-events-auto fixed top-[68px] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-[0_18px_40px_rgba(15,23,42,0.28)] dark:bg-slate-800"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <CheckCircle
                  size={18}
                  weight="fill"
                  className="shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span className="truncate">{toast}</span>
              </div>
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Đóng thông báo"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
