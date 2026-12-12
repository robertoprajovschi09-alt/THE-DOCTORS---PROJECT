// Treat instants as epoch milliseconds. The venue's local time must not depend
// on the visitor's device zone, nor on a fixed winter or summer UTC offset.
const formatter = new Intl.DateTimeFormat('ro-RO', {
  timeZone: 'Europe/Bucharest', hourCycle: 'h23',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
})
export const romaniaTime = (instant:number) => formatter.format(instant)

// The replay keeps one epoch across pauses, speed changes, and scrubbing.
export function replayClock(start:number) {
  const values = new Map<number,string>()
  return (elapsed:number) => {
    const second = Math.floor(elapsed)
    if (!values.has(second)) values.set(second,romaniaTime(start + second*1000))
    return values.get(second)!
  }
}

export function duration(seconds:number) {
  const m=Math.floor(seconds/60), s=seconds%60
  return m ? m+' min'+(s?' '+s+' s':'') : s+' s'
}
