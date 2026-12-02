import React from "react";

interface IPhoneFrameProps {
  children: React.ReactNode;
}

export function IPhoneFrame({ children }: IPhoneFrameProps) {
  return (
    <div className="relative flex h-dvh w-full flex-col md:h-auto md:w-auto">
      {/* Desktop iPhone hardware frame */}
      <div className="relative flex h-full w-full flex-col md:h-[min(960px,calc(100dvh-1.5rem))] md:w-[min(520px,calc(100vw-2rem))] lg:w-[500px] xl:w-[540px] md:rounded-[50px] md:bg-[var(--iphone-bezel)] md:p-[9px] md:shadow-[0_32px_70px_-24px_rgba(24,32,27,0.34),0_6px_18px_-6px_rgba(24,32,27,0.16),inset_0_0_0_1.5px_var(--iphone-rim)]">
        {/* Hardware side buttons (desktop only) */}
        <span
          aria-hidden="true"
          className="hidden md:block absolute -left-[3px] top-[116px] h-[28px] w-[3px] rounded-l-sm bg-[#2D312F]"
        />
        <span
          aria-hidden="true"
          className="hidden md:block absolute -left-[3px] top-[162px] h-[54px] w-[3px] rounded-l-sm bg-[#2D312F]"
        />
        <span
          aria-hidden="true"
          className="hidden md:block absolute -left-[3px] top-[228px] h-[54px] w-[3px] rounded-l-sm bg-[#2D312F]"
        />
        <span
          aria-hidden="true"
          className="hidden md:block absolute -right-[3px] top-[184px] h-[78px] w-[3px] rounded-r-sm bg-[#2D312F]"
        />

        {/* Inner screen viewport */}
        <div className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--surface-chat)] md:rounded-[42px] md:ring-1 md:ring-black/10">
          {/* iOS Status Bar + Dynamic Island (desktop only) */}
          <div
            aria-hidden="true"
            className="hidden md:flex shrink-0 items-center justify-between bg-[var(--surface-chrome)] px-7 pt-3 pb-1.5 text-[12px] font-semibold tracking-tight text-[var(--ink-primary)] select-none"
          >
            <span className="w-12 tabular-nums">9:41</span>

            {/* Dynamic Island */}
            <div className="flex h-[26px] w-[104px] items-center justify-end rounded-pill bg-[#0F1110] px-2.5 ring-1 ring-white/10">
              <span className="size-2.5 rounded-pill bg-[#1F2933] ring-1 ring-white/15" />
            </div>

            {/* Signal, Wi-Fi, Battery */}
            <div className="flex w-12 items-center justify-end gap-1.5">
              <svg
                viewBox="0 0 16 11"
                className="h-[10px] w-[15px] fill-current"
              >
                <rect x="0" y="7" width="2.5" height="4" rx="0.8" />
                <rect x="4" y="5" width="2.5" height="6" rx="0.8" />
                <rect x="8" y="2.5" width="2.5" height="8.5" rx="0.8" />
                <rect x="12" y="0" width="2.5" height="11" rx="0.8" />
              </svg>
              <svg
                viewBox="0 0 22 11"
                className="h-[10.5px] w-[21px]"
                fill="none"
              >
                <rect
                  x="0.75"
                  y="0.75"
                  width="17.5"
                  height="9.5"
                  rx="2.6"
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <rect
                  x="2.4"
                  y="2.4"
                  width="13.5"
                  height="6.2"
                  rx="1.3"
                  fill="currentColor"
                />
                <path
                  d="M20 3.8V7.2"
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* Chat application content */}
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>

          {/* iOS Home Indicator (desktop only) */}
          <div
            aria-hidden="true"
            className="hidden md:flex shrink-0 items-center justify-center bg-[var(--surface-chrome)] pt-1 pb-2"
          >
            <div className="h-[4px] w-[124px] rounded-pill bg-[var(--ink-primary)]/25" />
          </div>
        </div>
      </div>
    </div>
  );
}
