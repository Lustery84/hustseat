import { Buildings } from "@phosphor-icons/react";
import { useState } from "react";

interface RoomPhotoProps {
  src?: string;
  alt: string;
  className?: string;
}

export function RoomPhoto({ src, alt, className = "" }: RoomPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)] ${className}`}
      >
        <Buildings size={28} weight="duotone" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`block bg-[var(--surface-subtle)] object-cover ${className}`}
    />
  );
}
