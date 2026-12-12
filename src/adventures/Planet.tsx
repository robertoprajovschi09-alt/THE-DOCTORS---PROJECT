export function Planet({size=28,progress,muted=false}:{size?:number;progress?:number;muted?:boolean}) {
  return <svg width={size} height={size} viewBox="0 0 42 42" aria-hidden="true" fill="none">
    {progress!=null && <>
      <circle cx="21" cy="21" r="20" stroke="currentColor" opacity=".23"/>
      <circle cx="21" cy="21" r="20" pathLength="100" stroke="currentColor" strokeWidth="2"
        strokeDasharray={String(progress*100)+' 100'} transform="rotate(-90 21 21)" strokeLinecap="round"/>
    </>}
    <g transform="rotate(-25 21 21)" stroke="#141414" strokeWidth="1.5" strokeLinejoin="round">
      <circle cx="21" cy="21" r="12.5" fill={muted?'#b9b9bd':'#a3deff'}/>
      <path d="M14 16a8 8 0 0 1 7-4" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
      <path d="M10 16C-17 23 10 29 21 29S59 23 32 16l1 3C49 23 27 24 21 24S-7 23 9 19Z"
        fill={muted?'#eee':'#ff95cc'} stroke="currentColor" strokeWidth="1"/>
    </g>
    <path d="m32 4 1.2 3.2L37 8.5l-3.8 1.3L32 13l-1.3-3.2L27 8.5l3.7-1.3Z" fill="currentColor"/>
  </svg>
}
