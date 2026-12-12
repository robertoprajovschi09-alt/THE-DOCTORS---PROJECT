import type { SVGProps } from 'react'

// Pictograme desenate după capturile aplicației NIBIRU (viewBox 24, culoare = currentColor).
type P = SVGProps<SVGSVGElement> & { size?: number }
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Svg({ size = 24, children, ...rest }: P) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>{children}</svg>
}
const makeIcon = (body: React.ReactNode) => (p: P) => <Svg {...p}>{body}</Svg>

/* Bara de jos (contur, ~2px) */
export const IcHome = makeIcon(<path {...line} d="M4 10.2 12 3.5l8 6.7V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />)
export const IcTicket = makeIcon(<path {...line} d="M3 6h18v3.7a2.3 2.3 0 0 0 0 4.6V18H3v-3.7a2.3 2.3 0 0 0 0-4.6z" />)
export const IcPin = makeIcon(<g {...line}><path d="M12 21.5s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12z" /><circle cx="12" cy="9.5" r="2.6" /></g>)
export const IcCalendar = makeIcon(
  <g>
    <g {...line}><rect x="3.5" y="5" width="17" height="15.5" rx="1" /><path d="M3.5 10h17M8 3v4M16 3v4" /></g>
    <g fill="currentColor"><rect x="7" y="14" width="2" height="2" /><rect x="10.3" y="14" width="2" height="2" /><rect x="13.6" y="14" width="2" height="2" /><rect x="16.2" y="14" width="1.3" height="2" /></g>
  </g>,
)
export const IcUser = makeIcon(<g {...line}><circle cx="12" cy="7.5" r="4" /><path d="M5 21v-.5a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v.5" /></g>)

/* Antet Home */
export const IcSearch = makeIcon(<g {...line} strokeWidth={2.4}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></g>)
export const IcBell = makeIcon(<path fill="currentColor" d="M12 2.5a1.5 1.5 0 0 1 1.5 1.5v.7A6.5 6.5 0 0 1 18.5 11v4.2l2 2.3V19h-17v-1.5l2-2.3V11a6.5 6.5 0 0 1 5-6.3V4A1.5 1.5 0 0 1 12 2.5zM9.5 20h5a2.5 2.5 0 0 1-5 0z" />)
export const IcCart = makeIcon(<g {...line}><path d="M2.5 3.5h2.7l2.3 11.5h11l2-8H6.2" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="17" cy="19.5" r="1.4" /></g>)

/* Carduri de acțiune + Padel */
export const IcZap = makeIcon(<path {...line} d="M13.5 2.5 4.5 13.5h7l-1 8 9-11h-7z" />)
export const IcInfo = makeIcon(<g {...line}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="0.4" fill="currentColor" /></g>)
export const IcMic = makeIcon(<g {...line}><circle cx="16" cy="8" r="4.3" /><path d="m13 11-8.5 8.5 1 1L14 12M6.8 15.2l2 2" /></g>)
export const IcPadel = makeIcon(
  <g>
    <path {...line} d="M12 2.8a6.8 6.8 0 0 1 4.4 12c-1.4 1.2-2.6 2-3 3.4V21h-2.8v-2.8c-.4-1.4-1.6-2.2-3-3.4A6.8 6.8 0 0 1 12 2.8z" />
    <g fill="currentColor">{[[10, 7], [12, 7], [14, 7], [9, 9], [11, 9], [13, 9], [15, 9], [10, 11], [12, 11], [14, 11], [11, 13], [13, 13]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.75" />)}</g>
  </g>,
)

/* Săgeți */
export const IcArrowRight = makeIcon(<path {...line} d="M5 12h14m-5-5 5 5-5 5" />)
export const IcChevronRight = makeIcon(<path {...line} strokeWidth={1.6} d="m9.5 6 6 6-6 6" />)
export const IcChevronLeft = makeIcon(<path {...line} d="m14.5 6-6 6 6 6" />)
export const IcChevronDown = makeIcon(<path {...line} strokeWidth={1.6} d="m7 10 5 5 5-5" />)

/* Contul meu (pline, ca în aplicație) */
export const IcTickets = makeIcon(
  <path fill="currentColor" fillRule="evenodd" d="M6 6.5 18.5 4l.4 2.2H21v3.2a2.2 2.2 0 0 0 0 4.4v3.4H3v-3.4a2.2 2.2 0 0 0 0-4.4V6.2h3zM7.5 11h8v1.6h-8zm0 2.8h8v1.6h-8z" />,
)
export const IcDoc = makeIcon(<path fill="currentColor" fillRule="evenodd" d="M5 3.5h14a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM8.5 9.5v2h7v-2zm0 4v2h7v-2z" />)
export const IcGoblet = makeIcon(<g {...line}><path d="M7 3h10v5a5 5 0 0 1-10 0zM12 13v7M8 20.5h8" /></g>)
export const IcUserSolid = makeIcon(<g fill="currentColor"><circle cx="12" cy="7" r="4.5" /><path d="M3.5 21.5v-1A6.5 6.5 0 0 1 10 14h4a6.5 6.5 0 0 1 6.5 6.5v1z" /></g>)
export const IcLock = makeIcon(<g><path {...line} strokeWidth={2.4} d="M8 10V7.5a4 4 0 0 1 8 0V10" /><path fill="currentColor" fillRule="evenodd" d="M5 10h14a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm7 3.5a1.6 1.6 0 0 0-.8 3v2h1.6v-2a1.6 1.6 0 0 0-.8-3z" /></g>)
export const IcMoon = makeIcon(<g><circle cx="12" cy="12" r="9" {...line} /><path fill="currentColor" d="M12 4.5a7.5 7.5 0 0 1 0 15 5.5 5.5 0 0 0 0-15z" transform="rotate(180 12 12)" /></g>)
export const IcGlobe = makeIcon(<g {...line} strokeWidth={2.2}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.7 2.6 2.7 15.4 0 18M12 3c-2.7 2.6-2.7 15.4 0 18" /></g>)
export const IcQuestion = makeIcon(<path fill="currentColor" fillRule="evenodd" d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM9.2 9.6h2.1c0-.6.3-1.1.8-1.1s.8.4.8.9c0 .9-1.9 1.3-1.9 3.4v.6h2v-.4c0-1.3 2.2-1.6 2.2-3.7 0-1.8-1.3-2.8-3.1-2.8s-2.9 1.1-2.9 3.1zm1.7 5.2h2.2v2.1h-2.2z" />)
export const IcList = makeIcon(<g><g fill="currentColor"><rect x="2.5" y="4.5" width="3" height="3" /><rect x="2.5" y="10.5" width="3" height="3" /><rect x="2.5" y="16.5" width="3" height="3" /></g><path {...line} strokeWidth={2.6} strokeLinecap="butt" d="M8 6h13.5M8 12h13.5M8 18h13.5" /></g>)
export const IcPhone = makeIcon(<path fill="currentColor" d="M6.6 3.2 9.4 3l1.7 4.4-2.2 1.6a12.6 12.6 0 0 0 6.1 6.1l1.6-2.2 4.4 1.7-.2 2.8a2.2 2.2 0 0 1-2.4 2A16.6 16.6 0 0 1 4.6 5.6a2.2 2.2 0 0 1 2-2.4z" />)
export const IcBug = makeIcon(<g><path fill="currentColor" d="M8.5 6.5a3.5 3.5 0 0 1 7 0zM6.5 8h11a.5.5 0 0 1 .5.5V14a6 6 0 0 1-12 0V8.5a.5.5 0 0 1 .5-.5z" /><path {...line} strokeWidth={1.8} d="M2.5 9.5 6 11M21.5 9.5 18 11M2.5 14h3.5M21.5 14H18M3 19.5l3.5-2M21 19.5l-3.5-2M12 8.5V20" stroke="currentColor" /><path style={{ stroke: 'var(--bg)' }} strokeWidth={1.6} d="M12 9v11" /></g>)
export const IcLogout = makeIcon(<g {...line}><path d="M10 4H19.5v16H10" /><path d="M14 12H3.5m3.5-3.5L3.5 12 7 15.5" /></g>)
export const IcPencil = makeIcon(<path fill="currentColor" d="m15.2 4.4 4.4 4.4L8.3 20.1 3.5 20.5l.4-4.8zm1.4-1.4 1.6-1.6a1.3 1.3 0 0 1 1.8 0l2.6 2.6a1.3 1.3 0 0 1 0 1.8L21 7.4z" />)

/* Sigla NIBIRU (aproximată: glob alb cu valuri negre) */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label="NIBIRU" role="img">
      <circle cx="16" cy="16" r="15.5" fill="#fff" />
      <g fill="#000">
        <path d="M3 13c5-5 12-7 21-4 2 .7 3.6.4 5-.5-1.2 3-4.6 4.4-8 3.4-6-1.8-11-1.3-18 1.1z" />
        <path d="M2.4 19c6-4 13-5 20-2.4 2.6 1 5 .7 7.2-.6-1.5 3.6-5.6 5.4-10 3.7-5.2-2-10.6-1.8-17 .9z" />
        <path d="M8 26c4-2.5 8.5-3 13-1.3 1.5.6 3 .5 4.3-.2-1.2 2-3.6 3-6.2 2.2-3.6-1.1-7-1.2-11 .1z" />
      </g>
    </svg>
  )
}

/* Adventures */
export const IcCompass = makeIcon(<g {...line}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></g>)
export const IcScan = makeIcon(<g {...line}><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16" /></g>)
export const IcCheck = makeIcon(<path {...line} strokeWidth={2.6} d="m5 12.5 4.5 4.5L19 7.5" />)
export const IcExternal = makeIcon(<g {...line}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></g>)
export const IcClose = makeIcon(<path {...line} d="M6 6l12 12M18 6 6 18" />)
