export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-[0_6px_16px_rgba(185,28,28,0.22)] dark:shadow-[0_6px_18px_rgba(220,38,38,0.28)]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="4" y="5" width="16" height="4" rx="1.5" fill="currentColor" />
        <rect x="6" y="11" width="4" height="8" rx="1.5" fill="currentColor" />
        <rect x="14" y="11" width="4" height="8" rx="1.5" fill="currentColor" opacity="0.88" />
        <circle cx="12" cy="15" r="2" fill="currentColor" />
      </svg>
    </div>
  );
}
