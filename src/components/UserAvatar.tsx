"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import { isSafeHttpUrl } from "@/lib/profile";

interface UserAvatarProps {
  src?: string;
  name?: string;
  className?: string;
  fallbackMode?: "initial" | "icon";
  fallbackClassName?: string;
  iconSize?: number;
}

export default function UserAvatar({
  src,
  name,
  className = "size-8",
  fallbackMode = "initial",
  fallbackClassName = "bg-primary text-white text-[12px] font-extrabold",
  iconSize = 15,
}: UserAvatarProps) {
  // Track which specific URL failed to load so changing `src` automatically retries
  // without needing a synchronous setState inside useEffect.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeSrc = isSafeHttpUrl(src) ? src : null;
  const shouldShowImage = safeSrc !== null && failedSrc !== safeSrc;
  const initial = name?.trim().charAt(0).toUpperCase() || "U";

  if (shouldShowImage) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={safeSrc}
        alt={name ? `${name}'s profile picture` : "User profile picture"}
        onError={() => setFailedSrc(safeSrc)}
        className={`shrink-0 rounded-full object-cover object-top ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full ${className} ${fallbackClassName}`}
    >
      {fallbackMode === "icon" ? (
        <UserRound size={iconSize} />
      ) : (
        initial
      )}
    </span>
  );
}
