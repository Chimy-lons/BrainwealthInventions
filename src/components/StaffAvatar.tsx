"use client";

import { useState } from "react";

interface StaffAvatarProps {
  name: string;
  photoUrl?: string;
  size?: "md" | "lg" | "xl";
  className?: string;
}

const GRADIENTS = [
  "from-indigo-600 to-violet-600",
  "from-slate-700 to-indigo-700",
  "from-amber-500 to-orange-600",
  "from-emerald-600 to-teal-700",
  "from-blue-600 to-indigo-700",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BW";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export default function StaffAvatar({
  name,
  photoUrl,
  size = "lg",
  className = "",
}: StaffAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const sizeClasses = {
    md: "h-12 w-12 text-sm",
    lg: "h-24 w-24 text-2xl",
    xl: "h-28 w-28 sm:h-32 sm:w-32 text-3xl",
  }[size];

  const showImage = Boolean(photoUrl && photoUrl.trim() && !imgError);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-2xl ring-2 ring-white shadow-md ${sizeClasses} ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt={`${name} profile photo`}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${getGradient(
            name
          )} font-semibold tracking-wide text-white`}
          aria-label={name}
        >
          {getInitials(name)}
        </div>
      )}
    </div>
  );
}
