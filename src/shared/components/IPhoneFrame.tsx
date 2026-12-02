import React from "react";

interface IPhoneFrameProps {
  children: React.ReactNode;
}

export function IPhoneFrame({ children }: IPhoneFrameProps) {
  return (
    <div className="relative flex h-dvh w-full flex-col md:h-auto md:w-auto">
      {/* Desktop iPhone 17 Pro metallic titanium chassis */}
      <div className="relative flex h-full w-full flex-col md:h-[min(960px,calc(100dvh-1.5rem))] md:w-[min(520px,calc(100vw-2rem))] lg:w-[500px] xl:w-[540px] md:rounded-[56px] md:bg-gradient-to-b md:from-[#4E5450] md:via-[#2C302E] md:to-[#3E4340] md:p-[3px] md:shadow-[0_42px_85px_-24px_rgba(16,22,19,0.44),0_14px_28px_-12px_rgba(16,22,19,0.24),inset_0_1px_0.5px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(0,0,0,0.45)]">
        {/* Subtle titanium antenna bands (desktop only) */}
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute left-0 top-[82px] h-[2px] w-[3px] bg-black/35"
        />
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute right-0 top-[82px] h-[2px] w-[3px] bg-black/35"
        />
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute left-0 bottom-[82px] h-[2px] w-[3px] bg-black/35"
        />
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute right-0 bottom-[82px] h-[2px] w-[3px] bg-black/35"
        />

        {/* Machined hardware side buttons (desktop only) */}
        {/* Action button */}
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -left-[3.5px] top-[122px] h-[30px] w-[3.5px] rounded-l-[2px] bg-gradient-to-b from-[#5A605C] via-[#343936] to-[#232624] shadow-[-1px_0_2px_rgba(0,0,0,0.3)]"
        />
        {/* Volume up */}
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -left-[3.5px] top-[170px] h-[56px] w-[3.5px] rounded-l-[2px] bg-gradient-to-b from-[#5A605C] via-[#343936] to-[#232624] shadow-[-1px_0_2px_rgba(0,0,0,0.3)]"
        />
        {/* Volume down */}
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -left-[3.5px] top-[238px] h-[56px] w-[3.5px] rounded-l-[2px] bg-gradient-to-b from-[#5A605C] via-[#343936] to-[#232624] shadow-[-1px_0_2px_rgba(0,0,0,0.3)]"
        />
        {/* Side power button */}
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -right-[3.5px] top-[192px] h-[82px] w-[3.5px] rounded-r-[2px] bg-gradient-to-b from-[#5A605C] via-[#343936] to-[#232624] shadow-[1px_0_2px_rgba(0,0,0,0.3)]"
        />
        {/* Camera Control button (iPhone 16/17 Pro) */}
        <span
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -right-[2.5px] bottom-[210px] h-[52px] w-[2.5px] rounded-r-[2px] bg-gradient-to-b from-[#454A47] via-[#272B29] to-[#3B403D]"
        />

        {/* Ultra-thin black glass bezel */}
        <div className="relative flex h-full w-full flex-col md:rounded-[53px] md:bg-[#0B0C0B] md:p-[7px] md:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
          {/* Inner OLED screen viewport */}
          <div className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--surface-chat)] md:rounded-[46px] md:ring-1 md:ring-black/25">
            {/* iOS Status Bar + Dynamic Island (desktop only) */}
            <div
              aria-hidden="true"
              className="hidden md:flex shrink-0 items-center justify-between bg-[var(--surface-chrome)] px-7 pt-3 pb-1.5 text-[12.5px] font-semibold tracking-tight text-[var(--ink-primary)] select-none"
            >
              <span className="w-14 tabular-nums">9:41</span>

              {/* Dynamic Island with recessed lens */}
              <div className="relative flex h-[28px] w-[114px] items-center justify-between rounded-pill bg-[#070808] px-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)] ring-1 ring-white/[0.09]">
                <span className="h-[3px] w-7 rounded-pill bg-white/[0.07]" />
                <span className="relative flex size-3 items-center justify-center rounded-pill bg-[#0E1621] ring-1 ring-white/15">
                  <span className="size-1.5 rounded-pill bg-[#1F3A52]" />
                  <span className="absolute right-[2px] top-[2px] size-[2px] rounded-pill bg-white/55" />
                </span>
              </div>

              {/* Signal, Wi-Fi, Battery */}
              <div className="flex w-14 items-center justify-end gap-1.5">
                {/* Cellular signal */}
                <svg
                  viewBox="0 0 16 11"
                  className="h-[10px] w-[15px] fill-current"
                >
                  <rect x="0" y="7" width="2.4" height="4" rx="0.8" />
                  <rect x="4" y="5" width="2.4" height="6" rx="0.8" />
                  <rect x="8" y="2.5" width="2.4" height="8.5" rx="0.8" />
                  <rect x="12" y="0" width="2.4" height="11" rx="0.8" />
                </svg>

                {/* Wi-Fi */}
                <svg
                  viewBox="0 0 15 11"
                  className="h-[10px] w-[14px]"
                  fill="none"
                >
                  <path
                    d="M1.2 3.6C4.7 0.5 10.3 0.5 13.8 3.6"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                  <path
                    d="M3.6 6.2C5.8 4.2 9.2 4.2 11.4 6.2"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                  <circle cx="7.5" cy="9.2" r="1.2" fill="currentColor" />
                </svg>

                {/* Battery */}
                <svg
                  viewBox="0 0 23 11"
                  className="h-[10.5px] w-[22px]"
                  fill="none"
                >
                  <rect
                    x="0.75"
                    y="0.75"
                    width="18.5"
                    height="9.5"
                    rx="2.8"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="2.4"
                    y="2.4"
                    width="14.5"
                    height="6.2"
                    rx="1.4"
                    fill="currentColor"
                  />
                  <path
                    d="M21 3.8V7.2"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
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
              <div className="h-[4px] w-[132px] rounded-pill bg-[var(--ink-primary)]/25" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
