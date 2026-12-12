import { useEffect, useState } from 'react'
import { romaniaTime } from './romaniaTime'

export function RomaniaClock(){
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    // Re-read the clock after a background tab resumes instead of counting ticks.
    const update=()=>setNow(Date.now())
    const timer=window.setInterval(update,1000)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',update)
    }
  },[])
  const value=romaniaTime(now)
  return <time dateTime={new Date(now).toISOString()} title="Ora României" style={{fontVariantNumeric:'tabular-nums'}}>{value}</time>
}
