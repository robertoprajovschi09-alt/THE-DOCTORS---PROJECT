import type { ReactElement } from 'react'

// Planul de referință are 1741 × 913 unități. Geometria rămâne independentă de
// opțiunile de afișare, de traseu și de disponibilitatea din aplicație.
const lawn = '#a4ef89'
const sand = '#fff5e3'
const grass = 'url(#terrain-grass)'
const shades = ['#7eaf49','#689c45','#acc54e','#80af3c','#599649','#9ac44e']

function Landmarks() {
  return <defs>
    <linearGradient id="terrain-grass" x2=".95" y2=".6">
      <stop stopColor="#92df89"/><stop offset="1" stopColor="#a8e8a4"/>
    </linearGradient>
    <linearGradient id="terrain-water" gradientUnits="userSpaceOnUse" x1="1600" x2="1880" y2="43">
      <stop stopColor="#b0ebf0"/><stop offset="1" stopColor="#7bc9e7"/>
    </linearGradient>
    <linearGradient id="terrain-dune" gradientUnits="userSpaceOnUse" x1="700" x2="1460" y2="180">
      <stop stopColor="#fff7eb"/><stop offset="1" stopColor="#fff0d9"/>
    </linearGradient>
    <pattern id="terrain-tile" width="70" height="44" patternUnits="userSpaceOnUse">
      <path d="M0 0L70 44M0 44L70 0" stroke="#e9d7bd" strokeWidth=".85" opacity=".77"/>
      <circle cx="35" cy="22" r="2" fill="#eadac2"/>
    </pattern>
    <pattern id="terrain-lawn" width="61" height="53" patternUnits="userSpaceOnUse">
      <path d="M10 15l3 3 2-6m25 28 2 2 3-4" fill="none" stroke="#6dac54" opacity=".35" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M22 39h2m12-21h1" fill="none" stroke="#fff9cd" opacity=".58" strokeWidth="2.5" strokeLinecap="round"/>
    </pattern>
    <pattern id="terrain-ripples" width="87" height="67" patternUnits="userSpaceOnUse">
      <path d="M7 16q5 3 10 0t10 0m20 37q4 2 9 0t8 0" fill="none" stroke="white" opacity=".62" strokeWidth="1.4" strokeLinecap="round"/>
      <circle cx="70" cy="34" r="2.2" fill="white" opacity=".7"/>
      <circle cx="28" cy="40" r="1.2" fill="white"/>
    </pattern>
    <g id="terrain-tree">
      <circle cx="2.5" cy="3" r="7.5" fill="#294638" opacity=".21"/>
      <path fill="currentColor" d="M-7 0Q-9-5-4-6Q-1-10 4-6Q9-6 7 0Q9 5 4 6Q0 10-4 6Q-9 5-7 0Z"/>
      <path d="M-6-2Q-4-7 1-6Q6-5 4-2Q3 0-1 0Q-7 4-6-2" fill="#f3ffb5" opacity=".45"/>
      <path d="M-5 5Q3 7 7-1Q8 4 4 6Q0 10-5 5" fill="#245742" opacity=".3"/>
    </g>
    <g id="terrain-bush">
      <circle cx="1" cy="2" r="4.8" fill="#31643c" opacity=".21"/>
      <circle r="4.8" fill="currentColor"/>
      <circle cx="-1" cy="-1.5" r="2.7" fill="#deef8a" opacity=".55"/>
    </g>
    <g id="terrain-palm">
      <ellipse cx="4.5" cy="4.5" rx="8" ry="9" fill="#5f633a" opacity=".16"/>
      {[0,45,90,135,180,225,270,315].map((r,i) =>
        <path key={r} d="M0 1Q-7-10 3-13Q0-10 1-8L0-7L1-7Q3-3 0 1" transform={`rotate(${r})`} fill={i%2 ? '#6d9b40' : '#8db748'} stroke="#446a32" strokeWidth=".45"/>)}
      <circle r="2.7" fill="#467040"/><circle r="1.4" fill="#b9dd54"/>
    </g>
    <g id="terrain-circle">
      <circle r="17" fill="#e9dbbf"/>
      <circle r="14" fill="#fff1d8"/>
      <circle r="11.5" fill="#bce592" stroke="#eadcb7" strokeWidth="1.5"/>
      <circle r="8" fill="#94d58a"/>
    </g>
    <g id="terrain-boat">
      <path d="M-6-24Q-12 0-1 29Q10 10 7-21L3-24Z" fill="#30698d" opacity=".25" transform="translate(2 2)"/>
      <path d="M-7-24Q-11 0 0 29Q11 4 7-24Z" fill="#652355"/>
      <path d="M-5-22Q-7-1 0 23Q7-1 5-22Z" fill="#fbcddd"/>
      <rect x="-4" y="-19" width="8" height="11" rx="2" fill="#c13480"/>
      <rect x="-3.5" y="-5" width="7" height="8" rx="1" fill="#75315b"/>
    </g>
    <g id="terrain-car">
      <rect x="-2.5" y="-5" width="7.6" height="13" rx="2.6" fill="#433941" opacity=".19"/>
      <rect x="-3.8" y="-6.5" width="7.6" height="13" rx="2.4" fill="currentColor"/>
      <rect x="-3" y="-4.5" width="6" height="9.5" rx="1.3" fill="#68445f"/>
      <rect x="-3.4" y="-2.5" width="6.8" height="6" rx=".7" fill="currentColor"/>
    </g>
    <g id="terrain-bus">
      <rect x="-5.5" y="-17" width="12" height="38" rx="3" fill="#4a3054" opacity=".22"/>
      <rect x="-6" y="-19" width="12" height="38" rx="3" fill="#eca2bd" stroke="#fff6e3"/>
      <path d="M-5-15h10m-9 3v23m8-23v23m-9 4h10" stroke="#7e465e" strokeWidth="1.45"/>
      <rect x="-3" y="-8" width="6" height="9" fill="#fff1f4"/>
    </g>
    <g id="terrain-tent">
      <path d="M-3.5 6L0-6L7 6Z" fill="#377138" opacity=".24" transform="translate(1 1)"/>
      <path d="M-4-5L4-5L4 5H-4Z" fill="#c35191"/>
      <path d="M-5-5L0-4L0 4L-5 5Z" fill="#fff2e3"/>
      <path d="M0-4L5-5L5 5L0 4Z" fill="#ef91c7"/>
    </g>
    <pattern id="terrain-tents" width="13" height="14" patternUnits="userSpaceOnUse">
      <use href="#terrain-tent" x="6.5" y="7"/>
    </pattern>
    <pattern id="terrain-cabins" width="7" height="7" patternUnits="userSpaceOnUse">
      <rect x=".5" y=".5" width="5.6" height="5.6" fill="#a93871"/><path d="M.5 6V.5H6Z" fill="#e389b4"/>
    </pattern>
    <pattern id="terrain-bays" width="10.5" height="38" patternUnits="userSpaceOnUse">
      <path d="M0 1V37M0 19H10.5" stroke="#fff" strokeWidth="1.25"/>
    </pattern>
    <pattern id="terrain-rail" width="15" height="6" patternUnits="userSpaceOnUse">
      <rect width="15" height="5" fill="#c3b39d"/>
      <path d="M4 0v6m7-6v6" stroke="#736e71" strokeWidth="1.4"/>
    </pattern>
  </defs>
}

// Keep the coastline and tracks continuous during zoom and pan. The extra
// scenery beyond the map is decorative and has no destinations.
function Surroundings() {
  return <>
    <rect x="-1800" y="-1800" width="3600" height="4513" fill={lawn}/>
    <path d="M1542-1800C1668-1132 1460-604 1646 0L1611 100L1496 807L1345 913C1547 1010 1414 1251 1414 1470S1281 1885 1460 2713H1800V-1800Z" fill="url(#terrain-dune)"/>
    <path d="M0-1800H43V2713H0Z" fill="#dcdad4"/>
    <path d="M22-1800V2713" stroke="#fff9ee" strokeWidth="3"/>
    <path d="M50-1800V2713M683-1800V300" stroke="#fff9ee" strokeWidth="12"/>
    <path d="M-628-493C-165-300-333 505-510 640S-615 1344-680 1527M285-460Q250-332 358-282T367-139M1070 1111Q893 1259 741 1141M1355-742Q1271-644 1320-460T1278-213" fill="none" stroke="#92e383" strokeLinecap="round" strokeWidth="145"/>
    {[635,653].map(x=><rect key={x} transform={`translate(${x} -1800)`} width="15" height="4513" fill="url(#terrain-rail)"/>)}
  </>
}

function Shore() {
  const edge = 'M1671-1800C1830-1057 1516-541 1671-5C1661 151 1726 231 1701 331C1658 481 1614 566 1629 713Q1637 821 1622 917C1596 1094 1495 1445 1571 1768S1738 2441 1621 2713H3541V-1800Z'
  return <>
    <rect width="1741" height="913" fill="url(#terrain-dune)"/>
    <path d={edge} fill="url(#terrain-water)" stroke="#fffaf1" strokeWidth="5"/>
    <path d="M1799-476C1647-401 1650 54 1730 111S1879 294 1822 280Q1686 311 1685 435C1665 560 1636 575 1648 643Q1697 584 1822 626C1926 670 1781 723 1742 752Q1651 772 1643 913C1625 1066 1777 1239 2075 1293Q2240 1600 2410 631T1799-476Z" fill="#57b9e6" opacity=".28"/>
    <path d={edge} transform="translate(12)" fill="none" stroke="#fff" opacity=".5" strokeWidth="4"/>
    <path d={edge} fill="url(#terrain-ripples)" opacity=".84"/>
    <use href="#terrain-boat" transform="translate(1831 492) rotate(25) scale(.93)"/>
    <use href="#terrain-boat" transform="translate(2080 275) rotate(-82) scale(1.12)"/>
    <use href="#terrain-boat" transform="translate(1925 1246) rotate(-142) scale(.89)"/>
    <use href="#terrain-boat" transform="translate(1665 760) rotate(142) scale(1.33)"/>
    <use href="#terrain-boat" transform="translate(1715 811) rotate(133) scale(1.16)"/>
    <path fill={lawn} d="M690 0V196C815 92 1036 219 1193 230C1280 236 1358 206 1604 231C1716 242 1632 150 1646 0Z"/>
    <path fill={lawn} d="M678 914V256C698 280 680 350 683 432C682 658 650 888 735 888C889 888 1107 809 1345 914Z"/>
    <path d="M1570 474Q1530 578 1547 680M1531 514Q1508 587 1522 657" stroke="#f1dcc1" strokeWidth="1.4" fill="none" strokeDasharray="3 7"/>
    <g fontSize="16" letterSpacing="2" fontWeight="650" fill="#386e8f" textAnchor="middle" transform="translate(1691 583) rotate(-90)">
      <text y="-4">MAREA</text><text y="15">NEAGRĂ</text>
    </g>
    <g fontSize="14" letterSpacing="1.3" fontWeight="600" fill="#946859" textAnchor="middle">
      <text transform="translate(1574 580) rotate(-90)">STR. EMIL COSTINESCU</text>
      <text x="1396" y="885">STR. HENRI COANDĂ</text>
      <text x="1076" y="897" fill="#376246" fontSize="23" letterSpacing="3">COSTINEȘTI</text>
    </g>
  </>
}

function Camp() {
  return <>
    <text x="815" y="35" fontWeight="650" fontSize="21" fill="#365543" letterSpacing="1.5" textAnchor="middle">CAMPING</text>
    <rect transform="translate(793 56)" width="91" height="14" fill="url(#terrain-tents)"/>
    <rect transform="translate(801 79)" width="70" height="56" fill="url(#terrain-cabins)" opacity=".34"/>
    {Array.from({ length: 4 }, (_,i) => <g key={i} transform={`translate(0 ${18+i*37})`}>
      <rect transform="translate(913)" width="70" height="14" fill="url(#terrain-cabins)"/>
      <rect transform="translate(1016)" width="91" height="14" fill="url(#terrain-tents)"/>
      {[899,1001,1118].map(x=><path key={x} d={`M${x-8} -2q8 6 16 0q-6 9 0 18q-8-6-16 0q6-9 0-18Z`} fill="#ffd7bc" stroke="#d4b992"/>)}
      {i<3 && [916,1020].map(x=><path key={x} d={`M${x} 26h68`} stroke="#69964a" strokeWidth="6" strokeDasharray="0 11" strokeLinecap="round"/>)}
    </g>)}
    <path d="M743 49Q763 62 783 49Q771 65 783 82Q763 70 743 82Q756 65 743 49" fill="#ffebae" stroke="#debc84" strokeWidth="1.2"/>
  </>
}

function Roads() {
  const colors=['#e598b7','#c0729b','#edece0','#f9b8cb','#aaaac5']
  return <>
    <path fill={lawn} d="M57 0H628V223L519 222L386 125Q363 106 341 106H83Q57 106 57 79ZM57 154Q57 123 82 123H351Q364 123 378 132L493 223H86Q57 223 57 197ZM56 913V312Q56 253 90 253H628V913Z"/>
    <path fill="#8ade82" opacity=".8" d="M130 316Q164 278 274 305T488 340Q567 358 547 447C494 639 585 770 503 810Q470 829 390 800T228 826Q105 881 105 789Q105 711 135 628T115 432Q88 371 130 316Z"/>
    <path fill="#99e889" d="M134 711C204 501 88 381 167 341C258 289 297 442 440 383C567 331 533 515 476 532C286 595 498 811 388 779Q277 746 210 797C132 849 120 753 134 711Z"/>
    <rect x="101" y="291" width="452" height="563" fill="url(#terrain-lawn)" opacity=".55"/>
    <path fill="#dcdad4" d="M0 0H43V913H0ZM63 0H565L624 213Q624 222 608 222H528L389 118Q367 102 344 102H88Q63 102 63 81ZM65 151Q65 128 86 128H222L215 221H91Q65 221 65 198ZM265 126H349Q375 126 411 162L465 215H260Z"/>
    <path d="M22 0V914" stroke="#fef9eb" strokeWidth="3" fill="none"/>
    {[[79,12,33],[79,70,33],[470,12,9],[470,70,9],[76,137,14],[76,194,14]].map(([x,y,count]) =>
      <g key={x+'-'+y} transform={`translate(${x} ${y})`}>
        <rect width={10.5*count} height={y===70||y===194 ? 19 : 38} fill="url(#terrain-bays)"/>
        {Array.from({length: count*(y===70||y===194 ? 1:2)},(_,i)=>{
          const j=i*47+Math.floor(i/4)*21+x*17+y
          return (j%11<6) && <use key={i} href="#terrain-car" x={i%count*10.5+5} y={Math.floor(i/count)*19+9} color={colors[j%5]}/>
        })}
      </g>)}
    <circle cx="341" cy="158" r="23" fill="none" stroke="white" strokeWidth="2"/>
    <path d="M334 147v22m14-22v22m-14-11h14" fill="none" stroke="#fff" strokeWidth="5"/>
    <g transform="translate(339 156) rotate(-40)">
      <path d="M0 6V28M-4 26H4" stroke="#854078" strokeWidth="2"/>
      <ellipse rx="6" ry="10" cy="-3" fill="#bf5899"/>
      <ellipse rx="4" ry="3" cy="-8" fill="#672c50"/>
      <path d="M-18-18L18 17M3-5L-5 4" stroke="#572e62" strokeWidth="1.6"/>
    </g>
    {[492,516,538].map((v,i)=><use key={v} href="#terrain-bus" transform={`translate(${v} ${166+i*15}) rotate(42)`}/>)}
    <use href="#terrain-bus" transform="translate(563 149) rotate(-53)"/>
    <use href="#terrain-bus" transform="translate(136 239) rotate(90)"/>
    <g fill="#4c5352" fontSize="16" fontWeight="650" textAnchor="middle" letterSpacing=".7">
      <text x="140" y="120">PARCARE</text><text x="346" y="204">HELIPORT</text>
      <text x="467" y="110">STAȚIE</text><text x="467" y="127">AUTOBUZ</text>
      <text transform="translate(32 465) rotate(-90)">DN 39</text>
      <text transform="translate(621 581) rotate(-90)" letterSpacing="1.8">CALEA FERATĂ COSTINEȘTI – CONSTANȚA</text>
      <text x="539" y="887">GARA</text><text x="539" y="908">COSTINEȘTI</text>
    </g>
    <rect x="628" width="50" height="913" fill={lawn}/>
    {[635,653].map(x=><rect key={x} transform={`translate(${x})`} width="15" height="913" fill="url(#terrain-rail)"/>)}
    <rect x="625" y="222" width="50" height="31" fill={sand} opacity=".84"/>
    <path d="M628 218v39m42-39v39" stroke="#cb3489" strokeWidth="3" strokeDasharray="4 3"/>
    <rect x="653" y="775" width="15" height="154" rx="7.5" fill="#fffffa" stroke="#bdbba2"/>
    <path d="M656 797h9m-9 48h9m-9 50h9" fill="none" stroke="#8c3467" strokeWidth="7"/>
    <path d="M660 805v26m0 22v26m0 22v12" fill="none" stroke="#f1bfd3" strokeWidth="6"/>
  </>
}

function Plazas() {
  const tiles = 'M724 291L825 210Q913 141 1046 252L1123 266H1330Q1502 173 1580 353L1494 445L1455 658L1495 791L1423 835L1272 752L1254 628H1130L1134 381L838 315L759 378Z'
  const park = 'M705 429L858 424H1045Q1066 433 1063 460Q1061 477 1033 501Q1068 492 1065 539V761Q1065 817 969 835L777 858Q717 864 709 822C682 749 691 596 705 429Z'
  return <>
    <path d={tiles} fill="url(#terrain-tile)"/>
    <path d={park} fill={grass}/>
    <path d={park} fill="url(#terrain-lawn)"/>
    <path d="M715 301H759V381H715ZM776 389H863V414H776ZM847 307H888L866 398L846 410ZM889 389L935 334L1020 358V414H880ZM1028 328H1125V391L1102 413L1028 387ZM1078 479Q1104 458 1124 481V672H1077Z" fill="#cfe2a1"/>
    <path d="M1420 614V549Q1417 463 1375 422Q1318 356 1204 396Q1177 401 1139 419Q1246 311 1377 388Q1435 425 1435 491V612Z" fill="#b5e49a"/>
    <path d="M1444 510L1457 381L1505 378L1526 407L1593 419L1450 507M1468 510L1507 458L1485 774L1462 700Z" fill={grass}/>
    <path d="M1142 468H1201L1206 506H1214L1219 468H1358L1350 483Q1338 555 1253 535L1259 560L1290 615H1142ZM1263 564H1360L1384 611H1302ZM1255 482Q1293 458 1332 474Q1344 521 1357 541L1296 542Z" fill={grass} fillRule="nonzero"/>
    <path d="M1224 624H1297V689H1224ZM1363 488H1428L1419 538L1363 490Z" fill="#bfe7a2"/>
    <g fill="none" stroke={sand} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
      <path d="M765 418H1048M870 415Q847 535 895 582C941 642 1015 672 1074 679L1131 682M897 582Q1009 544 1067 477" strokeWidth="12"/>
      <path d="M1133 613L1210 507L1294 617M1133 554H1351M1210 507V472M1210 478L1296 464L1322 462M1132 620H1450M1349 537L1354 464"/>
      <path d="M1134 299V617M866 411L888 343L890 305H1127M914 303L928 336L957 365L1033 416" strokeWidth="8"/>
      <path d="M1133 465L1100 471L1073 466V675M1134 410Q1326 226 1438 463L1438 624" strokeWidth="9"/>
      <path d="M1135 412L1163 421H1296L1319 445M1133 466L1183 483L1207 489L1270 474L1298 464M1131 403L1130 623" strokeWidth="9"/>
      <path d="M1243 558L1298 620L1296 675L1280 684M1280 545Q1248 512 1271 477M1208 485L1137 470"/>
    </g>
    <use href="#terrain-circle" transform="translate(868 418) scale(.86)"/>
    <use href="#terrain-circle" transform="translate(896 582) scale(1.34)"/>
    <use href="#terrain-circle" x="1101" y="445"/>
    <use href="#terrain-circle" transform="translate(1175 554) scale(.72)"/>
    <use href="#terrain-circle" transform="translate(1318 441) scale(.63)"/>
    <use href="#terrain-circle" transform="translate(1209 486) scale(.52)"/>
    <path d="M1135 626H1227V698L1275 701V781H1080V698H1135Z" fill="#f3e3c5"/>
    <circle cx="1321" cy="508" r="37" fill="#fff3dc" stroke="#f8eaca" strokeWidth="6"/>
    {[0,1,2,3,4,5,6,7].map(i=><path key={i} d="M1321 508L1315 477Q1321 473 1327 477Z" transform={`rotate(${i*45} 1321 508)`} fill="#ecddbe"/>)}
    <circle cx="1321" cy="508" r="10" fill="#c4dc82" stroke="#fff5da" strokeWidth="4"/>
    <g transform="translate(1178 701)">
      <circle r="39" fill="#fff4e1"/><circle r="30" fill="#e9d8b8"/>
      <circle r="25" fill="#fff2db"/><circle r="20" fill="#a2dcdb"/>
      <path d="M-14 3A14 14 0 0 0 9 10M13 1A8 8 0 0 0 5-10" fill="none" stroke="#ecf9e3" strokeWidth="2" strokeLinecap="round"/>
      <circle r="10" fill="#ffaace" stroke="#ffecd0" strokeWidth="4"/>
    </g>
    {[1168,1237].map(x=><circle key={x} cx={x} cy="511" r="12" fill="#e6ea98" stroke="#efdcb7" strokeWidth="3" />)}
    {[[1155,657],[1199,657],[1370,305],[1409,303],[1460,399],[1462,431]].map(([x,y]) =>
      <use key={x+'-'+y} href="#terrain-palm" x={x} y={y}/>)}
  </>
}

// Even rows define the promenade. Loose groups mark the edge of the resort.
// The seed makes the same crowns and shadows reappear after each rerender.
function Vegetation() {
  const trees: ReactElement[] = []
  let seed = 851
  function noise() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function plant(x: number, y: number, size: number, bush: boolean) {
    const s = ((.6 + noise() * .65) * size).toFixed(2)
    const color = shades[Math.floor(noise() * shades.length)]
    trees.push(<use key={trees.length} href={bush ? '#terrain-bush' : '#terrain-tree'} color={color}
      transform={`translate(${Math.round(x)} ${Math.round(y)}) scale(${s})`}/>)
  }
  function row(x: number, y: number, endX: number, endY: number, spread = 8, size = 1, hedge = false) {
    const count = Math.ceil(Math.hypot(endX-x,endY-y) / ((hedge ? 12 : 10) * size))
    for (let i=0; i<count; i++) {
      const px = x + (endX-x)*i/count + (noise()-.5)*spread
      const py = y + (endY-y)*i/count + (noise()-.5)*spread
      plant(px,py,size,hedge || noise() < .32)
    }
  }
  // Railway, parking, campsite and the planted border on the west.
  row(599,0,622,216,23); row(614,0,592,126,17,.95)
  row(715,0,717,160,29); row(695,0,708,161,10,.88)
  row(78,215,477,217,9); row(225,135,222,215,16); row(258,132,258,215,16)
  row(425,175,456,216); row(407,214,442,207)
  row(83,275,244,298,36,1.22); row(81,301,99,494,25,1.45)
  row(535,532,572,850,28,1.45); row(119,876,353,802,42,1.28)
  row(221,420,316,492,95,1.5); row(486,352,556,327,68,1.25)
  row(271,688,330,620,66,1.6); row(102,742,146,606,30,1.38)
  // Outer ring
  row(795,209,877,173); row(877,175,1012,209,18); row(1012,212,1096,258,18)
  row(752,205,865,198); row(894,187,949,194,10,.85)
  row(1147,259,1397,253,4,.9,true); row(1392,239,1532,240,21,1)
  row(1528,245,1594,287,24); row(1591,276,1602,411,21)
  row(1604,413,1511,472,22); row(1521,459,1491,621,13,1.2)
  row(1491,612,1508,779,13); row(1513,644,1520,783,16,.91)
  row(1511,865,1406,834,12,1.06); row(1421,819,1313,827,19)
  row(1302,813,1290,631,7,.89); row(1287,805,1066,799,12)
  row(1064,693,1060,788,10); row(1060,791,963,839,17)
  row(711,885,785,890,12,1.27)
  row(700,765,706,461,22,1.12); row(719,650,724,469,18,.78)
  row(728,560,828,485,11,.96)
  row(707,397,724,280,8); row(723,276,822,275,8,.95)
  row(723,294,763,287,5,.67)
  // Gardens, courts and alleys
  row(783,412,842,414,3,.85,true); row(848,315,887,312,5,.87)
  row(885,317,869,396,4,.81)
  row(913,294,1130,293,2,.82,true); row(1145,294,1300,294,2,.8,true)
  row(927,329,1127,328,2,.76,true); row(887,378,913,353,7,.85)
  row(913,350,979,359,9,.89); row(971,359,1035,408,4,.74)
  row(918,414,1035,415,4,.74,true)
  row(1143,421,1202,379,6,.83); row(1202,377,1284,354,5,.76)
  row(1300,345,1404,400,4,.62,true); row(1404,405,1428,473,5,.6,true)
  row(1141,468,1207,477,4,.8); row(1220,475,1295,453,6,.87)
  row(1142,484,1142,613,4,.8,true); row(1272,609,1366,608,4,.88,true)
  row(1380,605,1426,607,4,.88)
  row(1246,634,1280,627,10,.85); row(1250,643,1250,693,7,.8)
  row(1461,475,1468,495,4,.72); row(1461,570,1460,709,4,.83,true)
  return <g>{trees}</g>
}

const illustration = <g aria-hidden="true" pointerEvents="none">
  <Landmarks/><Surroundings/><Shore/><Camp/><Roads/><Plazas/><Vegetation/>
</g>

export function Terrain() {
  return illustration
}
