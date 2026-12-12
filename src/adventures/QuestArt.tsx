const art = [
  // Film instantaneu
  <g key="summer" transform="rotate(-12 36 36)">
    <path d="M12 12h43v49H12z" fill="#fff" />
    <path d="M17 17h33v31H17z" fill="var(--blue)" />
    <circle cx="40" cy="27" r="6" fill="var(--yellow)" />
    <path d="M17 41 29 28l10 12 6-5 5 5v8H17z" fill="var(--pink)" />
    <path d="M24 54h18" />
  </g>,
  // Planetă cu inele
  <g key="secret" transform="rotate(-25 36 36)">
    <circle cx="36" cy="36" r="23" fill="var(--purple)" />
    <path d="M22 30q4-9 13-9" stroke="#fff" />
    <path d="M13 30C-8 39 15 46 36 46s44-7 23-16c11 9-57 9-46 0Z" fill="#fff" />
    <circle cx="43" cy="28" r="3" fill="var(--yellow)" />
  </g>,
  // Minge de baschet
  <g key="beat" transform="rotate(24 36 36)">
    <circle cx="36" cy="36" r="25" fill="var(--yellow)" />
    <path fill="none" d="M11 36h50M36 11v50M19 18c12 7 12 29 0 36M53 18c-12 7-12 29 0 36" />
  </g>,
  // Burger
  <g key="taste" transform="rotate(-8 36 36)">
    <path d="M12 42h48v6q0 11-11 11H23q-11 0-11-11z" fill="var(--yellow)" />
    <rect x="10" y="34" width="52" height="14" rx="7" fill="var(--pink)" />
    <path d="M9 34q7 13 14 5t14 1 11-1 14-4v-6H9z" fill="#b7ee76" />
    <path d="M10 31c0-25 52-25 52 0Z" fill="var(--yellow)" />
    <path d="m27 23 2-1m7-3 2 1m6 4 2-1" stroke="#fff" />
  </g>,
  // Calendar
  <g key="worlds" transform="rotate(9 36 36)">
    <rect x="12" y="15" width="46" height="43" rx="7" fill="#fff" />
    <path d="M12 27v-5q0-7 7-7h32q7 0 7 7v5Z" fill="var(--pink)" />
    <path d="M24 10v10m22-10v10M24 41l8 7 14-14" fill="none" />
  </g>,
]

export function QuestArt({ level }: { level: number }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" stroke="#101010" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {art[level - 1]}
      <path d="m58 3 2.5 8L68 14l-7.5 3L58 25l-3-8-7-3 7-3z" fill="#fff" strokeWidth="2" />
    </svg>
  )
}
