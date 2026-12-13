import { memo, useId, type CSSProperties, type ReactNode } from 'react'
import { preload } from 'react-dom'
import planet from './award-planet.webp'
import coin from './award-coin.webp'
import star from './award-star.webp'
import s from './Celebration.module.css'

// Warm the textures while the visitor is scanning the last QR.
export function PreloadAward() {
  for (const src of [planet, coin, star]) preload(src, { as: 'image' })
  return null
}

// Keep the original framing of each sprite. Clip the two gaps in the ring as
// well as the silhouette so the orbit and the stars can move behind it.
export function Mascot() {
  const id = useId()
  return <svg viewBox="456 310 1112 752" className={s.planet} aria-hidden="true">
    <defs>
      <clipPath id={id}>
        <path clipRule="evenodd" d="M653 703Q650 678 652 648Q643 646 644 620Q644 598 658 593
          C695 429 851 314 1002 314Q1133 314 1233 407
          C1364 361 1514 337 1554 407C1594 482 1511 585 1362 689
          C1365 885 1206 1057 1004 1057Q866 1057 764 958
          C622 991 486 1013 463 945C434 863 575 755 653 703Z
          M672 786Q632 813 609 856Q604 877 708 860Q685 824 672 786Z
          M1304 470L1302 486Q1323 518 1339 563Q1393 517 1402 493Q1405 459 1304 470Z"/>
      </clipPath>
      <clipPath id={id+'-lenses'}>
        <path d="M689 590L956 522Q982 735 848 753Q725 770 689 590ZM966 519L1244 450Q1290 648 1140 685Q1019 690 966 519Z"/>
      </clipPath>
      <linearGradient id={id+'-light'}>
        <stop stopColor="white" stopOpacity="0"/><stop offset=".58" stopColor="white" stopOpacity=".4"/>
        <stop offset=".7" stopColor="white" stopOpacity=".12"/><stop offset="1" stopColor="white" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <image href={planet} x="456" y="310" width="1112" height="752" clipPath={'url(#'+id+')'} />
    <g clipPath={'url(#'+id+'-lenses)'}>
      <path className={s.glint} d="M565 390h165L510 790H345Z" fill={'url(#'+id+'-light)'}/>
    </g>
  </svg>
}

export const Coin = memo(function Coin() {
  const id = useId()
  return <svg viewBox="568 222 860 878" aria-hidden="true">
    <defs>
      <clipPath id={id}>
        <path d="M572 695C572 454 790 225 1036 225C1258 225 1424 420 1424 634
          C1424 881 1206 1096 964 1096C744 1096 572 914 572 695Z"/>
      </clipPath>
    </defs>
    <image href={coin} x="568" y="222" width="860" height="878" clipPath={'url(#'+id+')'}/>
  </svg>
})

export const Star = memo(function Star() {
  const id = useId()
  return <svg viewBox="1390 770 204 205" aria-hidden="true">
    <defs>
      <clipPath id={id}>
        <path d="M1498 773C1509 773 1513 825 1535 839S1590 855 1590 867
          C1590 881 1542 884 1525 905S1506 971 1494 971
          C1482 971 1479 924 1466 908S1394 884 1394 872
          C1394 859 1448 851 1464 836S1487 773 1498 773Z"/>
      </clipPath>
    </defs>
    <image href={star} x="1390" y="770" width="204" height="205" clipPath={'url(#'+id+')'}/>
  </svg>
})

const sparks = Array.from({length: 24}, (_, i) => ({
  '--angle': i * 137.508 + 'deg',
  '--flight': (52 + i * 13 % 40) + 'cqw',
  '--delay': (330 + i * 53 % 280) + 'ms',
})) as CSSProperties[]

export const AwardScene = memo(function AwardScene({ children }: { children?: ReactNode }) {
  return <div className={s.scene} aria-hidden="true">
    <div className={s.aura}/>
    <div className={s.rings}><i/><i/><i/></div>
    <div className={s.sparks}>{sparks.map((style,i)=><i key={i} style={style}/>)}</div>
    <div className={s.smallCoin}><Coin/></div>
    <div className={s.mascot}><Mascot/></div>
    <div className={s.largeCoin}><Coin/></div>
    <div className={s.starA}><Star/></div>
    <div className={s.starB}><Star/></div>
    <div className={s.starC}><Star/></div>
    <div className={s.moon}/>
    {children}
  </div>
})
