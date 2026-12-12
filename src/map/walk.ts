// Coordinates are in the same 1741 × 913 illustration as Terrain and Sites.
// The network describes the demo's pedestrian paths, not GPS coordinates.
export type Point = [number, number]

const pins = {
  gateWest: [710, 228], gateEast: [1544, 824], arena: [1177, 746],
  parc: [944, 248], beraria: [806, 330], fool: [1335, 589], hype: [1378, 675],
  promenada: [1102, 445], stage: [1463, 307], museum: [1018, 612],
  south: [980, 536], wheel: [903, 444], rink: [795, 458], court: [1052, 372],
  padel: [1101, 373], zip: [1078, 531], gaming: [1384, 470], beach: [1512, 535],
  neon: [1100, 687], bunzo: [1165, 270], crispo: [1260, 270], luno: [1323, 379],
  marea: [1245, 405], solia: [1175, 445], parking: [339, 75], camping: [951, 97],
  station: [645, 854], bus: [507, 160], wcWest: [735, 323],
  wcNorth: [1337, 270], wcSouth: [1270, 680],
} satisfies Record<string, Point>

export const SPOTS: Record<string, Point> = pins

// A shared coordinate joins two paths. Buildings have separate access spurs so
// the shortest route can never take a shortcut through a venue.
const paths: (Point | keyof typeof pins)[][] = [
  // West access, the station and the train crossing.
  ['parking', [339, 113], [362, 115], [387, 127], [457, 184], [521, 234], [631, 235], [670, 235], 'gateWest'],
  ['bus', [476, 191], [457, 184]],
  ['station', [631, 841], [631, 235]],
  ['camping', [951, 110], [892, 110], [892, 151], [874, 161], [805, 166], [754, 179], [728, 192], 'gateWest'],

  // Berăria and the fairground. The west lane skirts the buildings.
  ['gateWest', [736, 239], [787, 239], [815, 241], [840, 267], [863, 286], [888, 305]],
  [[736, 239], [755, 261], [761, 289], [757, 353], [748, 369], [754, 388], [770, 396], [770, 418], [795, 418], [867, 418]],
  ['wcWest', [735, 356], [748, 369]],
  ['beraria', [815, 281], [815, 241]],
  ['parc', [921, 271], [903, 282], [915, 305]],
  [[888, 305], [915, 305], [1010, 306], [1134, 306], [1165, 306], [1260, 307], [1337, 313], [1392, 338], [1434, 353]],
  ['bunzo', [1165, 306]],
  ['crispo', [1260, 307]],
  ['wcNorth', [1337, 313]],
  ['stage', [1445, 337], [1434, 353]],

  // Courts, planet garden, its perimeter walk and two connections to the plaza.
  [[888, 305], [889, 343], [881, 377], [867, 418], [903, 421], [1011, 421], [1035, 416], [1052, 418], [1085, 421]],
  [[915, 305], [924, 341], [932, 359], [956, 367], [994, 389], [1035, 416]],
  ['rink', [795, 418]],
  ['wheel', [903, 421]],
  ['court', [1052, 403], [1052, 418]],
  ['padel', [1122, 397], [1111, 420]],
  [[867, 418], [864, 466], [869, 509], [879, 548], [895, 582], [929, 615], [965, 642], [1001, 662], [1035, 674], [1071, 680]],
  [[895, 582], [929, 571], [970, 553], [998, 536], [1031, 515], [1056, 493], [1073, 466]],
  ['south', [970, 553]],
  ['museum', [1035, 645], [1035, 674]],
  [[1073, 466], [1070, 507], [1069, 531], [1071, 620], [1071, 680], [1100, 683], [1132, 681]],
  ['zip', [1069, 531]],
  ['neon', [1100, 683]],

  // Promenade roundabout, central mall and food market.
  [[1085, 421], [1111, 420], [1133, 436], [1133, 464], [1102, 471], [1073, 466], [1067, 442], [1085, 421]],
  ['promenada', [1102, 471]], ['promenada', [1111, 420]], ['promenada', [1133, 436]],
  ['promenada', [1067, 442]], ['promenada', [1073, 466]], ['promenada', [1133, 464]],
  [[1134, 306], [1134, 387], [1133, 411], [1133, 436]],
  [[1134, 387], [1197, 343], [1235, 332], [1277, 332], [1323, 345], [1361, 362], [1395, 388], [1422, 421], [1437, 457]],
  [[1133, 411], [1156, 421], [1175, 421], [1245, 421], [1296, 421], [1317, 440], [1321, 462], [1351, 466]],
  ['luno', [1323, 345]],
  ['marea', [1245, 421]],
  ['solia', [1175, 421]],
  ['gaming', [1351, 466]],

  // Central garden, southern avenue, arena and eastern gate.
  [[1133, 464], [1132, 554], [1132, 609], [1132, 620], [1132, 681], [1164, 701], [1176, 723], 'arena'],
  [[1132, 620], [1232, 620], [1298, 620], [1367, 620], [1437, 620]],
  [[1232, 620], [1232, 680], [1202, 694], [1176, 723]],
  [[1132, 554], [1175, 554], [1243, 554], [1281, 554], [1328, 554], [1351, 537], [1351, 466]],
  [[1132, 609], [1175, 554], [1210, 508], [1210, 487], [1255, 477], [1294, 465], [1321, 462]],
  [[1351, 537], [1375, 538], [1418, 570], [1437, 569]],
  [[1210, 508], [1243, 554], [1298, 620]],
  ['fool', [1328, 554]],
  ['wcSouth', [1296, 668], [1298, 620]],
  ['hype', [1367, 652], [1367, 620]],
  [[1434, 353], [1432, 396], [1437, 457], [1441, 508], [1438, 538], [1437, 569], [1437, 620], [1444, 699], [1447, 749], [1482, 798], 'gateEast'],
  ['beach', [1468, 538], [1438, 538]],
]

const alleys = new Map<string, Map<string, number>>()
const points = new Map<string, Point>()
for (const path of paths) {
  let prev: Point | undefined
  for (const stop of path) {
    const pt = typeof stop === 'string' ? pins[stop] : stop
    const id = String(pt)
    if (!alleys.has(id)) {
      alleys.set(id, new Map())
      points.set(id, pt)
    }
    if (prev) {
      const length = Math.hypot(pt[0] - prev[0], pt[1] - prev[1])
      alleys.get(String(prev))!.set(id, length)
      alleys.get(id)!.set(String(prev), length)
    }
    prev = pt
  }
}

/** Shortest illustrated walk between two map pins, inclusive. */
export function walkingPath(from: string, to: string): Point[] {
  if (from === to || !Object.hasOwn(pins, from) || !Object.hasOwn(pins, to)) return []
  const start = String(SPOTS[from])
  const end = String(SPOTS[to])
  const distances = new Map([[start, 0]])
  const pending = new Set([start])
  const previous = new Map<string, string>()
  while (pending.size) {
    let next = start
    let best = Infinity
    for (const id of pending) {
      const d = distances.get(id)!
      if (d < best) {
        next = id
        best = d
      }
    }
    pending.delete(next)
    if (next === end) {
      const path: Point[] = []
      for (let id: string | undefined = end; id; id = previous.get(id)) path.push(points.get(id)!)
      return path.reverse()
    }
    // The plaza pin can start or end at any exit, but a through-route goes around the island.
    if (next === String(SPOTS.promenada) && next !== start) continue
    for (const [other, length] of alleys.get(next)!) {
      const distance = best + length
      if (distance >= (distances.get(other) ?? Infinity)) continue
      distances.set(other, distance)
      previous.set(other, next)
      pending.add(other)
    }
  }
  return []
}
