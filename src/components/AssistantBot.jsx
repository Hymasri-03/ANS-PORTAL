export function AssistantBot() {
  return (
    <svg className="bot" viewBox="0 0 120 140" role="img" aria-label="ANS help assistant">
      <defs>
        <linearGradient id="bw" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#c9d9f8" />
        </linearGradient>
        <linearGradient id="bn" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#123a9c" />
          <stop offset="1" stopColor="#050f33" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="134" rx="32" ry="5" fill="#0b1f5c" opacity=".16" />
      <path d="M60 16V7" stroke="#0b5bf5" strokeWidth="3" />
      <circle cx="60" cy="6" r="4.5" fill="#0b5bf5" />
      <path
        d="M92 88c14-2 18-14 16-26"
        stroke="url(#bw)"
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="108" cy="58" r="8" fill="#0b5bf5" />
      <path
        d="M28 90c-10 4-14 12-12 22"
        stroke="url(#bw)"
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="16" cy="114" r="7" fill="#0b5bf5" />
      <path d="M34 84h52l-6 40q-20 9-40 0z" fill="url(#bw)" />
      <rect x="12" y="36" width="9" height="22" rx="4.500" fill="#0b5bf5" />
      <rect x="99" y="36" width="9" height="22" rx="4.500" fill="#0b5bf5" />
      <rect x="18" y="15" width="84" height="64" rx="29" fill="url(#bw)" />
      <rect x="27" y="26" width="66" height="42" rx="19" fill="url(#bn)" />
      <circle cx="46" cy="45" r="6" fill="#5fd0ff" />
      <circle cx="74" cy="45" r="6" fill="#5fd0ff" />
      <path
        d="M52 56q8 6 16 0"
        stroke="#5fd0ff"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <text
        x="60"
        y="107"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans,sans-serif"
        fontWeight="800"
        fontSize="15"
        fill="#0b1f5c"
      >
        ANS
      </text>
    </svg>
  );
}
