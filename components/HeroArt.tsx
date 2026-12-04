/** Ilustrație decorativă: un drum printre dealuri, cu patru popasuri (etapele de vârstă). */
export function HeroArt({ label }: { label: string }) {
  const milestones = [
    { x: 118, y: 412, text: "3–5", fill: "#E2AE55" },
    { x: 214, y: 366, text: "5–7", fill: "#D48A62" },
    { x: 312, y: 318, text: "7–11", fill: "#7E9C7A" },
    { x: 420, y: 272, text: "11–15", fill: "#7FA6BF" },
  ];

  return (
    <svg viewBox="0 0 520 470" role="img" aria-label={label} className="hero-art">
      <defs>
        <clipPath id="hero-clip">
          <path d="M60 40C160-10 380-5 470 70c70 58 60 170 50 260-8 80-30 140-120 140H60C10 470 0 420 0 360V140C0 90 20 60 60 40z" />
        </clipPath>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBF1DF" />
          <stop offset="1" stopColor="#F4EBDD" />
        </linearGradient>
      </defs>

      <g clipPath="url(#hero-clip)">
        <rect width="520" height="470" fill="url(#hero-sky)" />

        {/* soare */}
        <circle cx="402" cy="112" r="58" fill="#FAEBCF" />
        <circle cx="402" cy="112" r="36" fill="#E2AE55" />

        {/* nori */}
        <g fill="#FFFDF9" opacity="0.95">
          <path d="M70 140c0-14 12-24 26-22 5-12 20-17 32-10 10-6 24 0 26 12 10 1 16 9 16 20H70z" />
          <path d="M270 92c0-10 9-17 19-15 4-9 15-12 23-7 8-4 18 0 19 9 7 1 12 7 12 13h-73z" />
        </g>

        {/* zmeu */}
        <path d="M168 118 L196 152 L168 194 L140 152 Z" fill="#D48A62" />
        <path d="M168 118 L168 194 M140 152 L196 152" stroke="#FFFDF9" strokeWidth="2" />
        <path d="M168 194c-6 14 8 20 0 34s6 22-2 32" stroke="#A35A35" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M168 194C150 260 140 330 122 396" stroke="#5F564D" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />

        {/* păsări */}
        <path d="M300 168q7-7 14 0q7-7 14 0M338 150q5-5 10 0q5-5 10 0" stroke="#5F564D" strokeWidth="1.8" fill="none" strokeLinecap="round" />

        {/* dealuri */}
        <path d="M0 322C90 262 190 276 270 304S440 250 520 282V470H0Z" fill="#DEE9F0" />
        <path d="M0 362C120 316 220 356 320 340S460 314 520 334V470H0Z" fill="#CFE0CA" />
        <path d="M0 412C140 384 330 422 520 392V470H0Z" fill="#B7CFB1" />

        {/* copaci */}
        <g>
          <rect x="468" y="300" width="5" height="22" rx="2" fill="#7A6450" />
          <circle cx="470.5" cy="292" r="16" fill="#7E9C7A" />
          <rect x="44" y="334" width="5" height="22" rx="2" fill="#7A6450" />
          <circle cx="46.5" cy="326" r="14" fill="#93AE8E" />
          <rect x="246" y="298" width="4" height="16" rx="2" fill="#7A6450" />
          <circle cx="248" cy="292" r="11" fill="#7E9C7A" />
        </g>

        {/* drum */}
        <path
          d="M70 470C110 440 90 424 130 408S200 380 220 364 290 336 318 316 380 288 440 268"
          stroke="#FBF7F0"
          strokeWidth="16"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M70 470C110 440 90 424 130 408S200 380 220 364 290 336 318 316 380 288 440 268"
          stroke="#E7DCCB"
          strokeWidth="2"
          strokeDasharray="2 10"
          fill="none"
          strokeLinecap="round"
        />

        {/* popasuri */}
        {milestones.map((m) => (
          <g key={m.text}>
            <circle cx={m.x} cy={m.y} r="25" fill="#FFFDF9" />
            <circle cx={m.x} cy={m.y} r="20" fill={m.fill} />
            <text
              x={m.x}
              y={m.y + 4.5}
              textAnchor="middle"
              fontSize={m.text.length > 3 ? 11 : 13}
              fontWeight="800"
              fill="#FFFDF9"
              fontFamily="var(--font-body), system-ui, sans-serif"
            >
              {m.text}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
