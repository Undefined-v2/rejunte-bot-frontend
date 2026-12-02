import React from "react";

export function RejunteAvatar({ className = "size-10" }: { className?: string }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#B9CBB6] bg-[#DDECD9] ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 44 44"
        fill="none"
        className="size-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Warm ceramic bowl */}
        <path
          d="M11 22.5H33C33 28.6 28.4 33 22 33C15.6 33 11 28.6 11 22.5Z"
          fill="#FFFFFF"
          stroke="#141916"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Wooden spoon handle */}
        <path
          d="M27.5 22.2L32.8 13.2"
          stroke="#141916"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Fresh herb leaf peeking out */}
        <path
          d="M20.5 22C16.8 18.8 16.5 13.8 21.4 11.8C24.4 15.2 23.6 19.6 20.5 22Z"
          fill="#1E5B3E"
          stroke="#141916"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Little cherry tomato */}
        <circle
          cx="15.5"
          cy="19.8"
          r="2.6"
          fill="#C96548"
          stroke="#141916"
          strokeWidth="1.3"
        />
        {/* Base shadow line */}
        <path
          d="M14.5 35.2H29.5"
          stroke="#141916"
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
        stroke="#1E5B3E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M44 128C39 115 47 106 58 109C57 119 52 125 44 128Z"
        fill="#C9E4C2"
        stroke="#1E5B3E"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M68 119C75 132 88 134 94 124C86 118 77 117 68 119Z"
        fill="#C9E4C2"
        stroke="#1E5B3E"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M84 113C81 100 89 92 100 96C98 105 92 110 84 113Z"
        fill="#C9E4C2"
        stroke="#1E5B3E"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M110 105C116 116 128 117 132 108C125 103 117 103 110 105Z"
        fill="#C9E4C2"
        stroke="#1E5B3E"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Hand-drawn garlic bulb */}
      <path
        d="M148 140C138 140 133 132 135 123C137 116 144 113 146 106H151C153 113 160 116 162 123C164 132 159 140 148 140Z"
        fill="#FAF8F4"
        stroke="#141916"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M148 108C145 119 144 130 146 139"
        stroke="#141916"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M149 108C152 119 153 130 151 139"
        stroke="#141916"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Ceramic bowl with tomatoes & wooden spoon */}
      <path
        d="M234 96L255 62"
        stroke="#141916"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse
        cx="257"
        cy="58"
        rx="6"
        ry="9"
        transform="rotate(32 257 58)"
        fill="#E9DCC9"
        stroke="#141916"
        strokeWidth="1.5"
      />

      {/* Tomatoes peeking from bowl */}
      <circle
        cx="198"
        cy="95"
        r="14"
        fill="#D6795C"
        stroke="#141916"
        strokeWidth="1.5"
      />
      <path
        d="M198 81C196 77 192 77 190 79M198 81C200 77 204 77 206 79"
        stroke="#1E5B3E"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle
        cx="222"
        cy="97"
        r="12"
        fill="#E29A63"
        stroke="#141916"
        strokeWidth="1.5"
      />

      {/* Bowl body */}
      <path
        d="M174 102H248C247 125 231 141 211 141C191 141 175 125 174 102Z"
        fill="#FFFFFF"
        stroke="#141916"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Ceramic stripe */}
      <path
        d="M177 113C196 116 226 116 245 113"
        stroke="#1E5B3E"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DemoIngredientsPhoto({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Foto de ingredientes sobre una tabla: tomates, huevos, pan de campo, queso y albahaca"
    >
      {/* Warm wooden kitchen counter */}
      <rect width="320" height="200" fill="#DDD2C0" />
      {/* Cutting board */}
      <rect
        x="22"
        y="22"
        width="276"
        height="156"
        rx="14"
        fill="#C9B293"
        stroke="#5E4C38"
        strokeWidth="1.5"
      />
      <path
        d="M36 48H284M36 96H284M36 144H284"
        stroke="#9A8162"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />

      {/* Sourdough bread slice */}
      <path
        d="M44 108C44 82 68 68 96 68C124 68 136 86 136 112C136 138 118 152 90 152C62 152 44 134 44 108Z"
        fill="#EFE3CC"
        stroke="#6B4F35"
        strokeWidth="3.5"
      />
      <circle cx="76" cy="102" r="3" fill="#C9B293" />
      <circle cx="98" cy="118" r="4" fill="#C9B293" />
      <circle cx="110" cy="94" r="2.5" fill="#C9B293" />

      {/* Two farm eggs */}
      <ellipse
        cx="176"
        cy="74"
        rx="20"
        ry="25"
        transform="rotate(-14 176 74)"
        fill="#F8F3E8"
        stroke="#4D4238"
        strokeWidth="1.6"
      />
      <ellipse
        cx="214"
        cy="86"
        rx="19"
        ry="24"
        transform="rotate(18 214 86)"
        fill="#F1E4CE"
        stroke="#4D4238"
        strokeWidth="1.6"
      />

      {/* Ripe tomatoes */}
      <circle
        cx="178"
        cy="138"
        r="24"
        fill="#C8533B"
        stroke="#47231C"
        strokeWidth="1.6"
      />
      <path
        d="M178 124L174 118M178 124L184 119M178 124L179 116"
        stroke="#275B3E"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle
        cx="218"
        cy="144"
        r="17"
        fill="#D66848"
        stroke="#47231C"
        strokeWidth="1.6"
      />
      <path
        d="M218 134L215 129M218 134L222 130"
        stroke="#275B3E"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Cheese wedge */}
      <path
        d="M244 52L284 72L264 114L236 96L244 52Z"
        fill="#F3D687"
        stroke="#6B5628"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="258" cy="78" r="3.2" fill="#DFBE68" />
      <circle cx="268" cy="92" r="2.4" fill="#DFBE68" />

      {/* Fresh basil leaves */}
      <path
        d="M126 154C126 138 140 130 152 136C148 148 138 156 126 154Z"
        fill="#2E6B47"
        stroke="#183A26"
        strokeWidth="1.4"
      />
      <path
        d="M246 144C250 128 266 122 276 130C270 142 258 148 246 144Z"
        fill="#2E6B47"
        stroke="#183A26"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function KitchenWallpaperPattern() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full opacity-[0.075]"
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
            stroke="#2B2722"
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
            stroke="#2B2722"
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
            stroke="#2B2722"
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
            stroke="#2B2722"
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
            stroke="#2B2722"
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
            stroke="#2B2722"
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
