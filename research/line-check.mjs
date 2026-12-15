// 运行 node research/line-check.mjs。仅校验一条假想雪道的几何与罚时。
// [沿坡的纵向距离 m, 相对中轴的横向位置 m, 两旗间净宽 m]。起点与终点不计门。
import assert from 'node:assert/strict'

const gates = [
  [60, 0, 14], [128, 5, 12], [192, -7, 12], [264, -13, 10],
  [328, 4, 10], [390, 13, 10], [450, -6, 10], [510, -13, 9],
  [574, 7, 9], [638, 14, 8], [698, -9, 9], [764, -3, 12]
]
const start = [0, 0], finish = [840, 0]
const speed = 20, minRadius = 32, penalty = 2
const fixed = n => n.toFixed(2)

// 两段等半径、反向圆弧相切。起末方向均朝下坡，横移在中点完成一半。
function segment([s0, x0], [s1, x1]) {
  const d = s1 - s0, h = Math.abs(x1 - x0)
  assert(d > h && d > 0)
  if (!h) return { length: d, radius: Infinity, at: () => x0 }
  const radius = (d*d + h*h) / (4*h)
  const offset = s => radius - Math.sqrt(radius*radius - s*s)
  const direction = Math.sign(x1 - x0)
  assert(Math.abs(offset(d/2) - h/2) < 1e-8)
  return {
    length: 4 * radius * Math.atan(h/d),
    radius,
    at: s => s <= (s0+s1)/2 ? x0 + direction*offset(s-s0) : x1 - direction*offset(s1-s)
  }
}

// 对每个门选择瞄准门心或略过。略过的门也可能恰好穿过，按真实交点判定。
function run(mask) {
  const length = [], radii = [], missed = []
  let from = start, previous = -1
  for (let i = 0; i <= gates.length; i++) {
    if (i < gates.length && !(mask & (1 << i))) continue
    const to = gates[i] ?? finish
    const part = segment(from, to)
    if (part.radius < minRadius) return null
    length.push(part.length)
    radii.push(part.radius)
    for (let j = previous + 1; j < i; j++) {
      const [s, x, width] = gates[j]
      if (Math.abs(part.at(s) - x) > width/2 + 1e-8) missed.push(j+1)
    }
    previous = i
    from = to
  }
  const meters = length.reduce((sum, n) => sum+n, 0)
  return { meters, radius: Math.min(...radii), missed, time: meters/speed + missed.length*penalty }
}

const paths = Array.from({length: 2**gates.length}, (_, mask) => run(mask)).filter(Boolean)
const center = run(2**gates.length - 1), straight = run(0)
assert.equal(center.missed.length, 0)
assert.deepEqual(straight.missed, [3, 4, 6, 7, 8, 9, 10, 11])
const fastest = list => list.reduce((a,b) => a.time <= b.time ? a : b)
const clean = fastest(paths.filter(p => !p.missed.length))
const shortcut = fastest(paths.filter(p => p.missed.length))
console.log('可行候选数', paths.length, ' / ', 2**gates.length)
for (const [name, p] of Object.entries({逐门对准中心:center, 直滑:straight, 全过最快:clean, 漏门最快:shortcut})) {
  console.log(name, fixed(p.meters)+' m', '最小半径', fixed(p.radius), '漏门编号', p.missed.join(',') || '无', fixed(p.time)+' s')
}
const worstSaving = Math.max(...paths.filter(p => p.missed.length)
  .map(p => (clean.meters - p.meters) / speed / p.missed.length))
console.log('本组候选中相对最快全过路线，每漏一门最多节省', fixed(worstSaving), 's（仅路程，未计减速）')
assert(clean.time < shortcut.time)

// 对照图使用单个圆弧，不要求穿门时回正。目标门中心向右 8 m，门宽 6 m。
for (const lead of [14, 17, 18, 22, 36]) {
  const radius = Math.max(minRadius, (lead*lead + 8*8)/16)
  const x = radius - Math.sqrt(radius*radius - lead*lead)
  console.log('提前', lead, 'm 转弯，横移', fixed(x), 'm', x >= 5 && x <= 11 ? '通过' : '漏门')
}
