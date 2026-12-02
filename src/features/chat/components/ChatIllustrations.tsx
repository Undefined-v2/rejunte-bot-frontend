import React from "react";

export function RejunteAvatar({ className = "size-10" }: { className?: string }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-pill border border-[var(--bubble-out-border)] bg-[var(--bubble-out)] ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 44 44"
        fill="none"
        className="size-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Ceramic bowl */}
        <path
          d="M11 22.5H33C33 28.6 28.4 33 22 33C15.6 33 11 28.6 11 22.5Z"
          fill="var(--surface-chrome)"
          stroke="var(--ink-primary)"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Wooden spoon handle */}
        <path
          d="M27.5 22.2L32.8 13.2"
          stroke="var(--ink-primary)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Fresh herb leaf */}
        <path
          d="M20.5 22C16.8 18.8 16.5 13.8 21.4 11.8C24.4 15.2 23.6 19.6 20.5 22Z"
          fill="var(--accent-bot)"
          stroke="var(--ink-primary)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Little cherry tomato */}
        <circle
          cx="15.5"
          cy="19.8"
          r="2.6"
          fill="var(--accent-warm)"
          stroke="var(--ink-primary)"
          strokeWidth="1.3"
        />
        {/* Base grounding line */}
        <path
          d="M14.5 35.2H29.5"
          stroke="var(--ink-primary)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
      </svg>
    </div>
  );
}

export function KitchenTableSketch({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 46 272 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Fresh rosemary / basil sprig on the left */}
      <path
        d="M20 138C56 124 92 108 132 102"
        stroke="var(--accent-bot)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M44 128C39 115 47 106 58 109C57 119 52 125 44 128Z"
        fill="var(--bubble-out)"
        stroke="var(--accent-bot)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M68 119C75 132 88 134 94 124C86 118 77 117 68 119Z"
        fill="var(--bubble-out)"
        stroke="var(--accent-bot)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M84 113C81 100 89 92 100 96C98 105 92 110 84 113Z"
        fill="var(--bubble-out)"
        stroke="var(--accent-bot)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M110 105C116 116 128 117 132 108C125 103 117 103 110 105Z"
        fill="var(--bubble-out)"
        stroke="var(--accent-bot)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Hand-drawn garlic bulb */}
      <path
        d="M148 140C138 140 133 132 135 123C137 116 144 113 146 106H151C153 113 160 116 162 123C164 132 159 140 148 140Z"
        fill="var(--surface-card)"
        stroke="var(--ink-primary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M148 108C145 119 144 130 146 139"
        stroke="var(--ink-primary)"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M149 108C152 119 153 130 151 139"
        stroke="var(--ink-primary)"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Ceramic bowl with tomatoes & wooden spoon */}
      <path
        d="M234 96L255 62"
        stroke="var(--ink-primary)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse
        cx="257"
        cy="58"
        rx="6"
        ry="9"
        transform="rotate(32 257 58)"
        fill="var(--surface-desk-elevated)"
        stroke="var(--ink-primary)"
        strokeWidth="1.5"
      />

      {/* Tomatoes peeking from bowl */}
      <circle
        cx="198"
        cy="95"
        r="14"
        fill="var(--accent-warm)"
        stroke="var(--ink-primary)"
        strokeWidth="1.5"
      />
      <path
        d="M198 81C196 77 192 77 190 79M198 81C200 77 204 77 206 79"
        stroke="var(--accent-bot)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle
        cx="222"
        cy="97"
        r="12"
        fill="#D68E57"
        stroke="var(--ink-primary)"
        strokeWidth="1.5"
      />

      {/* Bowl body */}
      <path
        d="M174 102H248C247 125 231 141 211 141C191 141 175 125 174 102Z"
        fill="var(--surface-chrome)"
        stroke="var(--ink-primary)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Ceramic stripe */}
      <path
        d="M177 113C196 116 226 116 245 113"
        stroke="var(--accent-bot)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function KitchenWallpaperPattern() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full opacity-[0.075] dark:opacity-[0.06]"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="rejunte-kitchen-doodles"
          width="156"
          height="156"
          patternUnits="userSpaceOnUse"
        >
          {/* Skillet */}
          <g
            transform="translate(18 20) rotate(-10)"
            stroke="var(--ink-primary)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="10" cy="10" r="8.5" />
            <path d="M18.5 10H29" />
          </g>

          {/* Tomato */}
          <g
            transform="translate(96 20) rotate(12)"
            stroke="var(--ink-primary)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="9" cy="11" r="7.5" />
            <path d="M9 3.5L6.5 1M9 3.5L11.5 1M9 3.5V0.5" />
          </g>

          {/* Herb leaf */}
          <g
            transform="translate(116 92) rotate(-18)"
            stroke="var(--ink-primary)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 16C4 8 10 3 18 2C17 10 12 16 2 16Z" />
            <path d="M2 16L13 6" />
          </g>

          {/* Lemon half */}
          <g
            transform="translate(22 96) rotate(8)"
            stroke="var(--ink-primary)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 10A9 9 0 0 1 20 10Z" />
            <path d="M11 10V3M11 10L6 5M11 10L16 5" />
          </g>

          {/* Wooden spoon */}
          <g
            transform="translate(72 68) rotate(-28)"
            stroke="var(--ink-primary)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <ellipse cx="6" cy="5" rx="4" ry="5" />
            <path d="M6 10V23" />
          </g>

          {/* Garlic */}
          <g
            transform="translate(76 120) rotate(6)"
            stroke="var(--ink-primary)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 17C4 17 2 13 3 9C4 6 7 5 8 2H10C11 5 14 6 15 9C16 13 14 17 9 17Z" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#rejunte-kitchen-doodles)" />
    </svg>
  );
}
