import React from "react";
import { cn } from "@/lib/utils";

export function CastraLogo({
  size = 28,
  showWordmark = true,
  className,
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="CASTRA logo"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="var(--accent)" />
        {/* Fortified citadel battlements & inner code chevron */}
        <path
          d="M8 12V9H12V11.5H16V9H20V11.5H24V9H28V12L26 14V25C26 26.1046 25.1046 27 24 27H12C10.8954 27 10 26.1046 10 25V14L8 12Z"
          fill="white"
          fillOpacity="0.18"
        />
        <path
          d="M15.2 14.5L11.5 18.2L15.2 21.9M20.8 14.5L24.5 18.2L20.8 21.9M19.2 13.5L16.8 22.9"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-semibold tracking-[0.14em] text-ink text-sm uppercase">
          CASTRA
        </span>
      )}
    </div>
  );
}
