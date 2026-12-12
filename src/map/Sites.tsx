// Fixed geometry in the drawing's 1741 × 913 coordinate system. Names, active
// states and hit targets are placed by the map, independent of the artwork.
const repeat = (n: number) => Array.from({ length: n }, (_, i) => i)
const plum = '#693067'
const blush = '#f59ecb'
const rose = '#da4f92'
const shadow = '#63335d'

function Materials() {
  return <defs>
    <linearGradient id="sites-roof" x2="0.35" y2="1">
      <stop stopColor="#ffe8ec"/><stop offset=".42" stopColor="#ffc2d9"/><stop offset="1" stopColor="#e680b6"/>
    </linearGradient>
    <linearGradient id="sites-stage" x2="0.9" y2="0.5">
      <stop stopColor="#ed4eaf"/><stop offset=".5" stopColor="#843879"/><stop offset="1" stopColor="#521f5b"/>
    </linearGradient>
    <radialGradient id="sites-globe" cx=".28" cy=".2" r=".83">
      <stop stopColor="#fff" stopOpacity=".62"/><stop offset=".48" stopColor="#fff" stopOpacity="0"/>
      <stop offset=".78" stopColor="#401c51" stopOpacity=".13"/><stop offset=".95" stopColor="#331045" stopOpacity=".52"/>
      <stop offset="1" stopColor="#6b405d" stopOpacity=".45"/>
    </radialGradient>
    <clipPath id="sites-orbit"><circle r="20"/></clipPath>
    <pattern id="sites-slat" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="4" fill="#ffc7da"/><path d="M1 0v4" stroke="#dc83b1" strokeWidth="1.2"/>
    </pattern>
    <pattern id="sites-stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
      <rect width="8" height="8" fill="#f6a4ce"/><rect width="4" height="8" fill="#ca5299"/>
    </pattern>
    <g id="sites-stall">
      <rect x="-5.5" y="-3.5" width="12" height="13" rx="1" fill={shadow} opacity=".2"/>
      <rect x="-6" y="-6" width="12" height="13" rx="1" fill="#ab5086"/>
      <rect x="-6" y="-7" width="12" height="10" rx="1" fill="currentColor"/>
      <path d="M-6-7H6L0-2Z" fill="#fff" opacity=".6"/><path d="M-6-7V3L0-2Z" fill="#fff" opacity=".25"/>
      <path d="M6-7V3L0-2Z" fill="#63104d" opacity=".19"/><path d="M-5 4H5" stroke="#fff1d1" strokeWidth="2" strokeDasharray="2 2"/>
    </g>
    <g id="sites-pavilion">
      <rect x="-8" y="-7" width="20" height="20" rx="1" fill={shadow} opacity=".19"/>
      <rect x="-10" y="-10" width="20" height="21" rx="1.2" fill="currentColor"/>
      <path d="M-10-10H10L0-2Z" fill="white" opacity=".68"/><path d="M-10-10V10L0-2Z" fill="white" opacity=".32"/>
      <path d="M10-10V10L0-2Z" fill="#532141" opacity=".2"/>
      <path d="M-10-10L10 10M10-10L-10 10" stroke="#fff" opacity=".32"/>
    </g>
    <g id="sites-canopy">
      <circle r="21" cx="4" cy="5" fill="#482640" opacity=".23"/>
      <circle r="20" fill="currentColor"/>
      {repeat(6).map(i => <path key={i} d="M0 0L0-20A20 20 0 0 1 10-17.32Z" transform={`rotate(${i * 60})`} fill="#fff3e8" opacity=".8"/>)}
      <circle r="20" fill="url(#sites-globe)" opacity=".55"/>
      <circle r="5" fill="currentColor"/><circle r="1.5" fill="#fff1d8"/>
    </g>
    <g id="sites-retail">
      <rect x="-23" y="-9" width="50" height="26" rx="2" fill={shadow} opacity=".2"/>
      <rect x="-25" y="-13" width="50" height="27" rx="2" fill="#a24976"/>
      <rect x="-25" y="-14" width="49" height="22" rx="2" fill="currentColor"/>
      <path d="M-25 8V-14H24L19-10H-20V4Z" fill="white" opacity=".4"/>
      <path d="M-20 4H19V-10L24-14V8H-25Z" fill="#6a2149" opacity=".16"/>
      <path d="M-24 10H23" stroke="#fff6e8" strokeWidth="5" strokeDasharray="4.3 4.3"/>
      <path d="M-23 13H21" stroke="#411c49" strokeWidth="1.8"/>
    </g>
    <g id="sites-kiosk"><rect width="10" height="14" x="-4" y="-5" rx="1.5" fill={plum} opacity=".3"/>
      <rect width="10" height="14" x="-5" y="-7" rx="1.5" fill="currentColor"/>
      <path d="M-4-5H4M-4 4H4" stroke="#fff4e1" strokeWidth="2"/></g>
  </defs>
}

function Row({ x, y, n, angle = 0, color = '#f2a0c9', scale = 1 }: {
  x: number; y: number; n: number; angle?: number; color?: string; scale?: number
}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} color={color}>
    {repeat(n).map(i => <use key={i} href="#sites-stall" x={i * 13.4}/>)}
  </g>
}

const spheres: [number, number, number, string, number][] = [
  [821, 565, 27, '#ffb547', 10], [797, 650, 16, '#ffdba7', -18], [899, 668, 23, '#b85549', -10],
  [921, 534, 12, '#a3ded4', 15], [960, 491, 16, '#ae7069', 34], [1009, 485, 12, '#ffda72', 0],
  [980, 536, 21, '#fc589a', -16], [1037, 553, 19, '#df9747', 7], [972, 597, 16, '#928cd9', 15],
  [1031, 625, 14, '#4d56b8', -12],
]

function Planets() {
  return <g>
    {spheres.map(([x, y, r, color, angle], i) => <g key={x} transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <ellipse cx="3" cy="6" rx="20" ry="19" fill="#2a4a39" opacity=".25"/>
      {i === 1 && <ellipse rx="36" ry="7" stroke="#997a8d" fill="none" strokeWidth="3" transform="rotate(-18)"/>}
      <circle r="20" fill={color}/>
      <g clipPath="url(#sites-orbit)">
        <g transform={`rotate(${angle})`}>
          {i === 0 && <path fill="#f27142" d="M-22-17H9L-4-13H16L-6-11L21-8L13-6L21-4L13-3L18 0L7-1L9 2L5 0L-6 2L4 3L-2 5L8 9L-13 9L-2 13L-22 12V6L-8 7L-18 4L-13 1L-22 2V-2H6L-5-5L2-7L-12-9L-9-12L-22-12Z"/>}
          {i === 2 && <path fill="#ffb497" d="M-20-6L-13-10L-2-8L3-16L13-13L17-8L4-10L1-6L12-5L20-10L19 0L12 2L8 8L0 6L-4-3L-10-2L-12 3L-5 7L-1 16L-9 13L-11 7L-18 6Z"/>}
          {(i === 1 || i === 4 || i === 6 || i === 7) && <g stroke={i === 4 ? '#703239' : i === 6 ? '#ef347a' : i === 7 ? '#a2632e' : '#daaf87'} strokeWidth="4" fill="none">
            <path d="M-22-15Q0-8 22-15M-22-8Q4-2 22-8M-22 4Q1 12 22 3M-22 12Q0 21 22 12"/>
            <path d="M-22-2Q4 6 22-2" strokeWidth="2"/>
          </g>}
          {(i === 3 || i === 8 || i === 9) && <path d="M-20-12Q-10-13 0-8L10-10L21-6V-3L8-6L-2-2L-8-7L-20-5ZM-21 0Q-10-4 0 3L9-1L24 2L16 9L9 5L4 10L-9 4L-20 6ZM-20 13L-12 8L3 15L19 9V21H-20Z" fill="#f8ffff" opacity={i === 9 ? .24 : .75}/>}
        </g>
        <circle r="20" fill="url(#sites-globe)"/>
      </g>
      {i === 1 && <path d="M-36 0A36 7 0 0 0 36 0" fill="none" stroke="#fff0cb" strokeWidth="3.5" transform="rotate(-18)"/>}
    </g>)}
    <path d="M755 811L810 772L840 727M810 772L874 810" stroke="#845a6f" fill="none" strokeWidth="1.4"/>
    <path d="M755 811h2M840 727h2M874 810h2" stroke={plum} strokeLinecap="round" strokeWidth="3.8"/>
    <use href="#sites-canopy" transform="translate(808 772) scale(1.95)" color="#f07eaf"/>
  </g>
}

function Rides() {
  return <g>
    <g transform="translate(903 442)">
      <path d="M-18 13L-6-5L18 13Z" stroke="#6b3668" strokeWidth="4" fill="none"/>
      <path d="M-20 13H21" stroke={rose} strokeWidth="6"/>
      <g transform="translate(0 -8) scale(1 .87)">
        <ellipse rx="23" ry="23" cx="3.5" cy="4" fill="none" stroke={plum} strokeWidth="4" opacity=".42"/>
        <circle r="22.5" stroke={rose} strokeWidth="3" fill="#fff" fillOpacity=".31"/>
        <circle r="16" stroke="#ad4382" strokeWidth="1.5" fill="none"/>
        {repeat(12).map(i => <g key={i} transform={`rotate(${i * 30})`}>
          <path d="M0 0L0-21" stroke={rose} strokeWidth="1.2"/>
          <circle cy="-23" r="3.4" stroke="#fff3f1" strokeWidth="1" fill={i % 2 ? plum : '#f74390'}/>
        </g>)}
        <circle r="5.5" fill="#ffda60" stroke="#fff" strokeWidth="2"/>
      </g>
    </g>
    <g transform="translate(916 244)">
      <circle cx="2" cy="3" r="17" fill="#ad527c"/>
      {repeat(10).map(i => <g key={i} transform={`rotate(${i * 36 + 10})`}>
        <path d="M0 0L1-29" stroke="#c64c8c" strokeWidth="1.5"/>
        <rect x="-3.5" y="-32" width="7" height="6" rx="1" fill={i % 2 ? '#f34f9b' : '#ffb356'}/>
      </g>)}
      <use href="#sites-canopy" color="#f04297" transform="scale(.78)"/>
    </g>
    <use href="#sites-canopy" transform="translate(964 219) scale(.8)" color="#ac3685"/>
    <use href="#sites-canopy" transform="translate(872 237) scale(.53)" color={plum}/>
    <rect x="886" y="197" width="51" height="24" rx="5" fill="#fbd1df" stroke="#b65c97" strokeWidth="2"/>
    <path d="M893 201V216M899 201V216M910 202l5 8M929 202l-8 8" stroke="#873f73" strokeWidth="3" strokeDasharray="3 2"/>
    <rect x="850" y="257" width="48" height="12" rx="5" fill="url(#sites-stripe)" stroke={rose} strokeWidth="1.2" transform="rotate(-30 874 263)"/>
    <use href="#sites-retail" transform="translate(962 262) scale(.77)" color="#ed92c4"/>
    <Row x={912} y={284} n={8} scale={.86}/>
    <Row x={818} y={210} n={4} scale={.75}/>
  </g>
}

function Games() {
  return <g>
    <rect x="774" y="430" width="43" height="48" rx="19" fill="#c26b82"/>
    <rect x="774" y="427" width="42" height="47" rx="19" fill="#f4886a" stroke="#fff4da" strokeWidth="2"/>
    <rect x="780" y="433" width="30" height="35" rx="14" fill="#ffb997" stroke="#fff4da" strokeDasharray="3 2"/>
    <use href="#sites-pavilion" transform="translate(837 441) scale(1.6 1.2)" color={blush}/>
    <use href="#sites-pavilion" transform="translate(844 470) scale(.92)" color="#ec5ca9"/>
    <g transform="translate(1031 355)">
      <rect x="1" y="3" width="91" height="38" fill="#93577e" opacity=".3"/>
      <rect width="45" height="36" fill="#e58e6b" stroke="#fffae8" strokeWidth="1.6"/>
      <path d="M22.5 0V36M0 13H10V23H0M45 13H35V23H45" stroke="#fff8eb" fill="#ffb379"/>
      <path d="M0 3A15 15 0 0 1 0 33M45 3A15 15 0 0 0 45 33" stroke="#fffae8" fill="none"/>
      <circle cx="22.5" cy="18" r="5" fill="none" stroke="#fff8eb"/>
      <rect x="50" width="40" height="37" fill="#4981b6" stroke="#fff" strokeWidth="1.5"/>
      <path d="M50 8H90M50 28H90M60 8V28M80 8V28" stroke="#fff" opacity=".92"/>
      <path d="M70 0V37" stroke="#274c7a" strokeWidth="2.8"/><path d="M70 0V37" stroke="#fff"/>
    </g>
    <Row x={1038} y={341} n={7} color="#f28cb9" scale={.94}/>
    <Row x={1071} y={402} n={4} color="#b680cf" scale={.8}/>
    <Row x={939} y={339} n={6} color="#f295b7" scale={.86}/>
    <Row x={889} y={400} n={5} scale={.68}/>
    <Row x={923} y={374} n={8} angle={22} scale={.82}/>
    <use href="#sites-pavilion" transform="translate(1013 352) scale(1.34 2.1)" color={blush}/>
    <use href="#sites-pavilion" transform="translate(1027 441) scale(1.2)" color={plum}/>
    <use href="#sites-pavilion" transform="translate(986 439) scale(1.56 1.2)" color="#f97aac"/>
    <use href="#sites-canopy" transform="translate(954 458) scale(.88)" color={rose}/>
    <use href="#sites-kiosk" x="840" y="406" color={rose}/>
    <g transform="translate(1378 472) rotate(45)">
      <rect x="-18" y="-15" width="38" height="34" rx="4" fill="#8b477b"/>
      <rect x="-18" y="-18" width="36" height="32" rx="4" fill="url(#sites-stage)" stroke="#ff9dc9" strokeWidth="2"/>
      <path d="M-8-8H6L13 5L9 8L4 3H-4L-10 8L-14 4Z" fill="#ffdeec" transform="rotate(-45)"/>
      <path d="M-7-6V0M-10-3H-4M2-4H4M5-1H7" transform="rotate(-45)" stroke={plum} strokeWidth="2"/>
    </g>
    <g stroke={plum} strokeWidth="1.25">
      <path d="M1380 271L1527 447M986 438L1091 540" opacity=".75"/>
      <path d="M1384 269L1531 445M990 436L1095 538" opacity=".6"/>
      <circle cx="1529" cy="446" r="4" fill={rose}/><circle cx="1382" cy="270" r="4" fill={rose}/>
      <rect x="1386" y="283" width="19" height="12" fill="url(#sites-stripe)" transform="rotate(49 1395 289)"/>
      <rect x="1071" y="515" width="19" height="12" fill="url(#sites-stripe)" transform="rotate(45 1080 521)"/>
    </g>
  </g>
}

function Market() {
  return <g>
    <Row x={1010} y={274} n={9} color="#fdb1c1"/>
    <Row x={1199} y={274} n={3} color="#fba8c7"/>
    <Row x={1295} y={274} n={2} color="#ffa9c8"/>
    <Row x={1150} y={337} n={5} scale={.81} color="#ffb693"/>
    <Row x={1146} y={351} n={2} scale={.85} angle={38}/>
    <Row x={1193} y={388} n={4} angle={72} color="#ef8bbb"/>
    <Row x={1269} y={385} n={3} color="#dc81bd" angle={90}/>
    <Row x={1194} y={433} n={8} scale={.94} color="#fc8aa3"/>
    <Row x={1139} y={450} n={2} angle={90} scale={.82}/>
    <Row x={1237} y={454} n={5} scale={.79} color="#fcb7c3"/>
    <Row x={1350} y={383} n={4} angle={45} color="#e178a8"/>
    <Row x={1391} y={421} n={4} angle={70} color="#c882cb"/>
    <Row x={1414} y={466} n={6} angle={90} color="#d773ba"/>
    <Row x={1366} y={500} n={3} angle={0} scale={.88}/>
    <Row x={1373} y={519} n={3} color="#f596b8"/>
    <Row x={1351} y={542} n={3} angle={23}/>
    <Row x={1365} y={443} n={2} scale={.86} angle={-45}/>
    <Row x={1300} y={401} n={3} scale={.81} angle={-28}/>
    <Row x={1104} y={498} n={9} angle={90} color="#fa91b2"/>
    <path d="M1082 487V614M1094 638V675" stroke="#be5190" strokeWidth="8"/>
    <path d="M1082 487V614M1094 638V675" stroke="#f88abd" strokeWidth="7" strokeDasharray="2 3"/>
    <use href="#sites-pavilion" transform="translate(1108 489) scale(1.34)" color="#f48eb7"/>
    <use href="#sites-pavilion" transform="translate(1100 653) scale(2 2)" color="#be528f"/>
    <Row x={1503} y={450} n={4} angle={107} scale={.85}/>
    <Row x={1487} y={557} n={4} angle={90} scale={.82} color="#7ab5d3"/>
    <Row x={1470} y={635} n={8} angle={87} scale={.8}/>
    <use href="#sites-retail" transform="translate(1165 271) scale(1 .79)" color="#f77e45"/>
    <use href="#sites-retail" transform="translate(1260 271) scale(1 .79)" color="#eb5a7f"/>
    <use href="#sites-retail" transform="translate(1323 378) rotate(24) scale(1 .78)" color="#9361c5"/>
    <use href="#sites-retail" transform="translate(1240 402) scale(1 .76)" color="#4db9cf"/>
    <use href="#sites-retail" transform="translate(1170 444) scale(.8 .95)" color="#acd03e"/>
    <use href="#sites-retail" transform="translate(1209 452) scale(.65 .3)" color="#fc9aba"/>
    <use href="#sites-retail" transform="translate(1394 570) rotate(41) scale(.61 .8)" color="#b76db3"/>
    <use href="#sites-retail" transform="translate(738 324) rotate(90) scale(.92 1.09)" color={rose}/>
    <use href="#sites-retail" transform="translate(1337 275) scale(1.04 1.2)" color={rose}/>
    <use href="#sites-retail" transform="translate(1266 691) rotate(90) scale(1.33 1.2)" color={rose}/>
    <g transform="translate(1557 379)">
      <rect x="-32" y="-25" width="69" height="55" rx="3" fill="#ca6696"/>
      <rect x="-32" y="-25" width="66" height="50" rx="3" fill="url(#sites-roof)"/>
      <rect x="-23" y="-17" width="48" height="32" fill="#7e8dce" stroke="white" strokeWidth="2"/>
      <use href="#sites-canopy" transform="scale(.6)" color="#ffb34e"/>
    </g>
    {[940,1002,1058,1146,1287,1415].map(x=><use key={x} href="#sites-pavilion" transform={`translate(${x} 312) rotate(40) scale(.45)`} color="#f4c578"/>)}
    <g transform="translate(1511 534)">
      <rect x="-29" y="-12" width="35" height="29" rx="2" fill="#bd774c" opacity=".45"/>
      <rect x="-29" y="-15" width="34" height="28" fill="url(#sites-slat)"/>
      <path d="M-21 6V-12H-4V6" fill="none" stroke="#813479" strokeWidth="3.5"/>
      <use href="#sites-canopy" transform="translate(5 8) scale(.45)" color="#47acc0"/>
    </g>
  </g>
}

function Venues() {
  return <g>
    <g transform="translate(806 333)">
      <rect x="-38" y="-45" width="84" height="101" rx="3" fill={shadow} opacity=".2"/>
      <rect x="-41" y="-49" width="83" height="100" rx="2" fill="#ecc4c2"/>
      <rect x="-39" y="-47" width="79" height="93" fill="url(#sites-roof)"/>
      <path d="M-37-44L0-14L37-44V43L0 15L-37 43Z" fill="#fff0e2" opacity=".43"/>
      <path d="M-37-44L0-14V15L-37 43M0-14L37-44M0 15L37 43" stroke="#fff1cd" strokeWidth="2" fill="none"/>
      <path d="M-35-29H35M-35-21H35M-35 22H35M-35 30H35" stroke="#a65282" strokeWidth="4.5" strokeDasharray="1.5 2" opacity=".34"/>
      <rect x="-16" y="-32" width="32" height="66" rx="8" fill="#efb1c2" stroke="#fff1d2" strokeWidth="1.5"/>
      <rect x="-10" y="-26" width="20" height="54" rx="5" fill="#cc759a" opacity=".58"/>
      <path d="M-8 43H9" stroke="#af5795" strokeWidth="6"/>
      <Row x={-34} y={48} n={7} scale={.85}/>
      <use href="#sites-kiosk" x="35" y="-4" color="#bc4983"/>
      <use href="#sites-kiosk" x="-35" y="-4" color="#bc4983"/>
    </g>
    <rect x="707" y="397" width="61" height="78" rx="4" fill="#6a446e"/>
    <rect x="707" y="394" width="59" height="73" rx="4" fill="#a16f97"/>
    <path d="M707 394L736 423L766 394Z" fill="#f3cee5" opacity=".42"/>
    <path d="M720 429H734M727 422V436" stroke="#fff" strokeWidth="5"/>
    <use href="#sites-retail" transform="translate(1228 384) scale(.62 .54)" color={blush}/>
    <g transform="translate(1463 307) rotate(33)">
      <path d="M-27-50H87V-21L55-15H-22Z" fill="url(#sites-roof)"/>
      <path d="M-13-49H73V-37H-13ZM-25-24L-1-35H57L83-24V-13L56-24H-1L-25-13Z" fill="url(#sites-stage)"/>
      <path d="M-15-44H75M-17-26L2-30H55L78-26" stroke="#ffc2ef" strokeWidth="3" strokeDasharray="1.5 3" fill="none"/>
      <path d="M-20-19L-5-27H57L77-19V-13L60-18H0L-20-13Z" fill="#f59ac5"/>
      <path d="M-19-13L-10-17M62-16L76-12" stroke={plum} strokeWidth="5"/>
      <rect x="5" y="-16" width="43" height="15" rx="1" fill="url(#sites-slat)"/>
    </g>
    <use href="#sites-retail" transform="translate(1419 269) scale(.55 .6)" color={plum}/>
    <g transform="translate(1336 590)">
      <rect x="-45" y="-30" width="60" height="40" rx="6" fill="#da6595"/>
      <rect x="-45" y="-33" width="59" height="39" rx="6" fill="url(#sites-roof)"/>
      {[12,19,26].map(r=><path key={r} d={`M${-9-r} 7a${r} ${r} 0 0 1 ${r*2} 0`} fill="none" stroke="#c04d8a" strokeWidth="3"/>)}
      <rect x="-21" y="2" width="24" height="8" rx="2" fill={plum}/>
    </g>
    <g transform="translate(1177 769)">
      <path d="M-56 2L-30-13H33L57 2V46H-56Z" fill={shadow} opacity=".24"/>
      <path d="M-56-1L-30-17H33L55-1V42H-56Z" fill="url(#sites-roof)"/>
      <path d="M-50 13L-106 5V17L-41 24H43L108 16V4L51 13Z" fill="url(#sites-stage)"/>
      <path d="M-105 8L-54 15H54L108 7" fill="none" stroke="#e87fc7" strokeWidth="1.4"/>
      <path d="M-95-4L-65 0M-74-8L-51-6M-25-6H23M53-6L76-8M66 0L96-4" stroke={plum} strokeWidth="6"/>
      <rect x="-54" y="1" width="108" height="11" fill="url(#sites-stripe)" rx="1.8"/>
      <path d="M-49 5H49M-48 9H47" stroke="#ffdaec" strokeWidth="1.6" strokeDasharray="2 2"/>
      <path d="M-40 19H40V36H-40Z" fill="url(#sites-stage)"/>
      <rect x="-19" y="19" width="38" height="10" rx="1" fill="url(#sites-slat)"/>
      <path d="M-37 32H38" stroke="#ffbfde" strokeDasharray="3 2" strokeWidth="5"/>
    </g>
    {[1079,1120,1239,1278].map(x=><g key={x}>
      {[700,723,746].map(y=><use key={y} href="#terrain-palm" x={x} y={y}/>)}
    </g>)}
    <g transform="translate(1100 686)">
      <path d="M-22 8H12L10 46H-22Z" fill="#902971"/>
      {[0,1,2,3].map(i=><path key={i} d={`M-23 ${i*10+4}l5-6H7l5 6`} fill="none" stroke={i % 2 ? '#f88ad0' : '#9ce7ff'} strokeWidth="3"/>)}
    </g>
  </g>
}

function Hype() {
  return <g>
    <use href="#sites-canopy" transform="translate(1313 641) scale(.75)" color="#dd4f94"/>
    <use href="#sites-canopy" transform="translate(1351 633) scale(.46)" color="#c5448f"/>
    <path d="M1304 672Q1344 689 1378 651" stroke="#d95391" fill="none" strokeWidth="9"/>
    <path d="M1304 672Q1344 689 1378 651" stroke="#ffb2da" fill="none" strokeWidth="5"/>
    <circle cx="1339" cy="662" r="13" fill="#df71b4"/><circle cx="1339" cy="662" r="7" fill="#faafcf"/>
    <use href="#sites-retail" transform="translate(1402 694) rotate(82) scale(1.38 .97)" color="#feca72"/>
    <g transform="translate(1342 726)">
      <rect x="-36" y="-38" width="77" height="78" fill="#ad457d"/>
      <rect x="-37" y="-42" width="75" height="78" fill="url(#sites-roof)"/>
      <path d="M-33-36H35M-33-29H35M-33-22H35M-33 20H35M-33 28H35" stroke={rose} strokeWidth="2.8"/>
      <rect x="-31" y="-15" width="61" height="27" rx="13" fill="url(#sites-stage)"/>
      <path d="M-18 2L-11-3L-6 2L1-3L6 2L13-3L18 2" fill="none" stroke="#ffefbd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M-14 32H40M-9 40H42M16-36H35M12-28H33" stroke={plum} strokeWidth="8" strokeDasharray="8 8"/>
    </g>
    <Row x={1315} y={777} n={6} scale={.82}/>
    <Row x={1318} y={794} n={3} scale={1.22}/>
    <use href="#sites-pavilion" transform="translate(1386 791) rotate(-17) scale(.76)" color={blush}/>
    <use href="#sites-pavilion" transform="translate(1404 781) rotate(-17) scale(.76)" color={blush}/>
    <use href="#sites-pavilion" transform="translate(1465 741) rotate(-10) scale(1.3)" color="#ffc39d"/>
    <use href="#sites-pavilion" transform="translate(1430 747) rotate(-10) scale(1.15)" color="#ffc39d"/>
    <circle cx="1457" cy="782" r="16" stroke="#ae5686" strokeWidth="2" fill="url(#sites-stripe)"/>
  </g>
}

const buildings = <g aria-hidden="true" pointerEvents="none">
    <Materials/>
    <Planets/>
    <Market/>
    <Games/>
    <Rides/>
    <Venues/>
    <Hype/>
    <use href="#sites-pavilion" transform="translate(793 222) scale(1.2)" color="#ffc49e"/>
    <use href="#sites-pavilion" transform="translate(793 256) scale(1.2)" color="#ffc49e"/>
    <path d="M709 220H778M1475 752L1484 802H1542" stroke="#962471" strokeWidth="10" fill="none"/>
    <path d="M713 220H773M1475 753L1484 802H1536" stroke="#ffbcdd" strokeWidth="2.5" strokeDasharray="2 6" fill="none"/>
  </g>

export function Sites() {
  return buildings
}
