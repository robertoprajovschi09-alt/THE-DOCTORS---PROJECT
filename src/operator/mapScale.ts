// Common view and occupancy bands for both Operator scenarios.
export const operatorBox = {x:714, y:210, w:884, h:536}

export const levels = [
  { name:'Liber', range:'0–49%', color:'#2bd991', max:49 },
  { name:'Moderat', range:'50–69%', color:'#ffda45', max:69 },
  { name:'Aglomerat', range:'70–89%', color:'#ff902f', max:89 },
  { name:'Critic', range:'90–100%', color:'#ff504b', max:100 },
]
export const levelFor = (load:number) => levels.findIndex(l=>Math.floor(load)<=l.max)
