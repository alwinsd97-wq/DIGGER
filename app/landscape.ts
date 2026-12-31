import type { Design } from './model'
import { palette } from './palettes'

export function randomStream(seed: number) {
  let state = Math.trunc(seed) || 1
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

export function terrain(d: Design, width: number, height: number) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = width),
    h = (canvas.height = height)
  const ctx = canvas.getContext('2d')!
  const p = palette(d.scene)
  const cherry = d.scene === 1,
    canyon = d.scene === 2,
    night = d.scene === 3
  const palm = d.scene === 4,
    city = d.scene === 5
  const rnd = randomStream(d.seed * 51 + 23)
  const rand = (n: number) => Math.floor(rnd() * n)
  const pick = (...set: string[]) => set[rand(set.length)]
  const pixel = (x: number, y: number, color: string, dx = 1, dy = 1) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(dx), Math.floor(dy))
  }
  function ball(x: number, y: number, rx: number, ry: number, c: string) {
    for (let i = -Math.floor(ry); i <= ry; i++) {
      const half = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2))
      pixel(x - half, y + i, c, 1 + 2 * half)
    }
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color + 'bb')
    g.addColorStop(1, color + '00')
    ctx.fillStyle = g
    ctx.fillRect(Math.floor(x - r), Math.floor(y - r), Math.ceil(r * 2), Math.ceil(r * 2))
  }
  // Interpolate coarse random samples, accumulating fine detail over several octaves.
  function noise(step: number, amplitude: number, octaves: number) {
    const values = new Float32Array(w)
    for (let i = 0; i < octaves; i++) {
      let a = rnd(),
        b = rnd()
      for (let x = 0; x < w; x++) {
        if (x % step === 0) {
          a = b
          b = rnd()
        }
        values[x] += (a + ((b - a) * (x % step)) / step - 0.5) * amplitude
      }
      step = Math.max(1, Math.round(step / 2))
      amplitude *= 0.55
    }
    return values
  }
  const horizon = Math.floor(h * 0.644)
  const unit = Math.min(w / 480, h / 160)
  const sunX = Math.round(w * (0.66 + rnd() * 0.1))
  const sunY = Math.round(h * (night ? 0.236 : 0.31))
  const sunR = Math.round((canyon || city ? 23 : 14) * unit)
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, p.top)
  sky.addColorStop(0.58, p.mid)
  sky.addColorStop(1, p.horizon)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, horizon)
  for (let i = 0; i < 90; i++) pixel(rand(w), rand(horizon), p.white + '16', rand(16) + 2)
  const sparkles = randomStream(d.seed * 11)
  if (d.stars) {
    for (let i = 0; i < (night || city ? 205 : 25); i++) {
      const x = sparkles() * w,
        y = sparkles() * h * 0.48
      pixel(x, y, p.white + 'c7')
      if (sparkles() > 0.88) {
        pixel(x - 1, y, p.white + '94', 3)
        pixel(x, y - 1, p.white + '94', 1, 3)
      }
    }
  }
  glow(sunX, sunY, sunR * 3.6, night ? '#b5b5e3' : p.sun)
  // Cut the crescent and neon stripes out of the disc so the sky shows through.
  for (let dy = -sunR; dy <= sunR; dy++) {
    if (city && dy >= 0 && dy % 4 < (dy < sunR / 2 ? 1 : 2)) continue
    const arc = Math.round(Math.sqrt(sunR ** 2 - dy ** 2))
    for (let dx = -arc; dx <= arc; dx++) {
      if (night && (dx - 0.42 * sunR) ** 2 + (dy + 0.28 * sunR) ** 2 < sunR ** 2) continue
      pixel(sunX + dx, sunY + dy, p.sun)
    }
  }

  // Separate random streams keep the terrain unchanged when skies are toggled.
  const air = randomStream(d.seed * 137)
  function cloud(x: number, y: number, span: number) {
    for (let i = 0; i < 7; i++)
      pixel(x + air() * span - span * 0.75, y + air() * 6, p.cream + '99', air() * span * 0.45 + 4)
    for (let i = 0; i < 28; i++) {
      const at = air() - 0.5
      const r = span * (0.035 + air() * 0.115)
      const base = Math.floor(y - air() * span * (0.2 - Math.abs(at) * 0.39))
      const cx = x + at * span
      ball(cx, base, r, r * 0.76, p.white)
      pixel(cx - r, base, p.white, 2 * r, y - base)
      ball(cx - 1, base + 2, r * 0.85, r * 0.52, p.cream)
      if (i % 3) ball(cx - 3, y - 2, r * 1.05, r * 0.37, p.blue)
    }
    for (let i = 0; i < 18; i++)
      pixel(x + (air() - 0.5) * span * 1.4, y + air() * 4, p.white, 2 + span * air() * 0.22)
  }
  if (d.clouds) {
    for (const [x, y, size] of [
      [0.08, 0.225, 82],
      [0.29, 0.18, 43],
      [0.96, 0.256, 108],
      [0.6, 0.14, 34],
      [0.845, 0.41, 65],
      [0.19, 0.435, 95],
      [0.45, 0.52, 46],
    ]) {
      cloud(x * w + air() * 28 - 14, y * h + air() * 6, size * unit)
    }
  }
  if (d.stars && !night && !city) {
    for (let i = 0; i < 7; i++) {
      const x = w * 0.56 + air() * 45,
        y = h * 0.12 + air() * 17
      pixel(x, y, p.rock, 2)
      pixel(x + 3, y, p.rock, 2)
      pixel(x + 2, y + 1, p.rock)
    }
  }

  function peak(cx: number, top: number, half: number) {
    const roughness = noise(19, 9, 5),
      drifts = noise(10, 13, 4),
      fissure = noise(8, 5, 4)
    for (let x = Math.max(0, Math.floor(cx - half)); x < Math.min(w, cx + half); x++) {
      const u = (x - cx) / half,
        fade = Math.abs(u)
      const slope = canyon ? 0.09 * fade + (fade > 0.31 ? 0.46 : 0) + 0.48 * fade : fade ** 0.9
      const ridge = Math.round(top + slope * (horizon - top) + roughness[x])
      const light = x > cx + fissure[x] ? p.face : p.rock
      if (ridge >= horizon) continue
      pixel(x, ridge, light, 1, horizon - ridge)
      if (canyon) {
        for (let j = 0; j < 3; j++) pixel(x, ridge + 1 + j * 4, p.snow + '88')
        if (rand(9) < 2) pixel(x, ridge + 3, p.ink + '55', 1, rand(17) + 2)
        continue
      }
      const ice = top + (horizon - top) * 0.275 + drifts[x] + Math.sin(x * 0.5) * 3
      for (let y = ridge; y < Math.min(horizon, ice + 10); y++) {
        const shaded = x < cx + Math.sin(y * 0.53) * 3 + (y - top) * 0.24
        const streak = Math.sin((x + y * (shaded ? 0.81 : -0.88)) * 0.52) * 2
        if (!palm && (y < ice + streak || (y < ice + 6 && rand(11) < 2)))
          pixel(x, y, shaded ? (rand(7) ? p.blue : p.snow) : p.snow)
        else if (y < ridge + 2 + Math.abs(streak)) pixel(x, y, p.face)
        else if (streak > 1 && rand(5) < 2) pixel(x, y, p.rock + '67')
      }
    }
  }
  const background = noise(38, 23, 6)
  for (let x = 0; x < w; x++) pixel(x, h * 0.46 + background[x], p.far, 1, h * 0.4)
  if (!city) {
    for (const [x, y, span] of [
      [0.07, 0.27, 0.22],
      [0.37, 0.41, 0.21],
      [0.56, 0.39, 0.17],
      [0.89, 0.26, 0.25],
      [0.25, 0.27, 0.23],
      [0.72, 0.36, 0.21],
    ]) {
      peak(w * x + rand(32) - 16, h * (palm ? y * 0.46 + 0.3 : y) + rand(16) - 8, span * w)
    }
  } else {
    for (let layer = 0; layer < 2; layer++) {
      for (let x = 0; x < w;) {
        const bw = 6 + rand(22),
          y = horizon - 5 - rand(layer ? 32 : 54)
        const wall = layer ? p.dark : p.rock
        pixel(x, y, wall, bw, horizon - y)
        pixel(x + 2, y - 4, wall, bw - 5, 4)
        if (rand(2)) pixel(x + 4, y - 11, wall, 1, 9)
        pixel(x + bw - 2, y, p.pop + '85', 1, horizon - y)
        for (let i = x + 2; i < x + bw - 3; i += 4)
          for (let j = y + 3; j < horizon; j += 4)
            if (rand(4)) pixel(i, j, pick(p.pop, p.flower, p.lime) + 'b0', 2, 2)
        x += bw + rand(4)
      }
    }
  }

  // The valley opens at the center to leave a long path of reflected light.
  for (let j = 0; j < 3; j++) {
    const mountain = noise(37, 12 - j * 2, 5)
    const base = [p.far, p.hills, p.coast][j]
    for (let x = 0; x < w; x++) {
      const edge = Math.abs(x / w - 0.52) * 2
      const y = Math.round(horizon + h * (j * 0.06 - 0.047) - edge ** 1.7 * h * 0.245 + mountain[x])
      if (y >= horizon || (city && j < 2)) continue
      const crown = rand(3 + j * 2)
      pixel(x, y - crown, base, 1, horizon - y + crown)
      if (!canyon && !palm && !city && rand(6) === 1) {
        for (let k = 0; k < 4; k++) pixel(x - k, y - 10 + k * 2, base, 1 + k * 2, 3)
      }
    }
  }

  if (cherry || night) {
    const x = Math.round(w * 0.77),
      y = horizon - 6
    ball(x, y + 6, 32, 8, p.coast)
    if (cherry) {
      for (let floor = 0; floor < 3; floor++) {
        const reach = 13 - floor * 2,
          base = y - 9 * floor
        pixel(x - reach + 5, base - 6, p.dark, reach * 2 - 9, 7)
        for (let i = x - reach + 7; i < x + reach - 4; i += 4) pixel(i, base - 4, p.sun, 2, 3)
        for (let i = -reach; i <= reach; i++)
          pixel(x + i, base - 11 + Math.floor(Math.sqrt(Math.abs(i)) * 1.55), p.ink, 1, 3)
        pixel(x - reach, base - 8, p.ink, 1, 3)
        pixel(x + reach, base - 8, p.ink, 1, 3)
      }
      pixel(x, y - 36, p.ink, 1, 11)
    } else {
      pixel(x - 3, y - 24, p.snow, 7, 24)
      pixel(x - 3, y - 24, p.blue, 2, 24)
      pixel(x - 5, y - 25, p.ink, 11, 2)
      pixel(x - 3, y - 30, p.ink, 7, 5)
      pixel(x - 2, y - 29, p.sun, 5, 4)
      pixel(x - 4, y - 31, p.pop, 9, 2)
      glow(x, y - 28, 14, p.sun)
    }
  }

  const reflection = document.createElement('canvas')
  reflection.width = w
  reflection.height = horizon
  reflection.getContext('2d')!.drawImage(canvas, 0, 0)
  for (let y = horizon; y < h; y++) {
    const depth = y - horizon
    pixel(0, y, depth > 9 ? p.water : p.surf, w)
    ctx.globalAlpha = 0.58
    ctx.drawImage(reflection, rand(5) - 2, horizon - depth - 1, w, 1, 0, y, w, 1)
    ctx.globalAlpha = 1
    for (let j = 0; j < 28; j++)
      pixel(rand(w), y, pick(p.surf, p.water, p.shine, p.water) + '85', 1 + rand(14))
    for (let j = 0; j < 3; j++) pixel(sunX + rand(43) - 23, y, p.shine + 'bf', rand(14) + 2)
  }

  function pine(x: number, base: number, size: number) {
    const trunk = Math.max(1, Math.round(size * 0.05))
    pixel(x - trunk / 2, base - size, p.ink, trunk, size)
    for (let i = 9; i >= 0; i--) {
      const r = size * (0.042 + i * 0.015)
      for (let j = -Math.round(r); j <= r; j++) {
        const y = base - size + (i * 0.08 + (Math.abs(j) / r) * 0.107) * size + rand(3)
        const light = (x < w / 2 ? j : -j) > 0
        pixel(x + j, y, p.ink, 1, rand(4) + size * 0.067)
        pixel(x + j, y, light ? p.leaf : p.dark, 1, rand(3) + 1)
        if (light && rand(3) === 0) pixel(x + j, y - 1, p.grass, 1, 2)
      }
    }
  }
  function plant(x: number, y: number, sz: number) {
    if (cherry) {
      pixel(x - 3, y - sz, p.ink, 6, sz)
      for (let i = 0; i < 47; i++) {
        const a = rnd() * Math.PI * 2,
          r = rnd() * sz * 0.55
        const cx = x + Math.sin(a) * r,
          cy = y - sz + Math.cos(a) * r * 0.64
        const radius = rand(8) + sz * 0.1
        ball(cx, cy, radius, radius * 0.73, p.leaf)
        ball(cx, cy - 3, radius, radius * 0.64, p.grass)
        ball(cx + 2, cy - 6, radius * 0.84, radius * 0.46, p.lime)
        for (let j = 0; j < 7; j++) pixel(cx + rand(22) - 11, cy - rand(16), p.flower, 2, 2)
      }
    } else if (palm) {
      for (let i = 0; i < sz; i++) pixel(x + Math.sin((i / sz) * 3) * 4, y - i, p.ink, 4, 2)
      for (let j = 0; j < 14; j++) {
        const length = sz * (0.23 + rnd() * 0.41),
          direction = j % 2 === 0 ? -1 : 1
        for (let i = 0; i < length; i++) {
          const t = i / length
          pixel(
            x + direction * i,
            y - sz + (0.6 * t * t - (0.2 + j * 0.06) * t) * length,
            pick(p.dark, p.leaf, p.ink),
            1,
            Math.sin(t * 3) * 7 + rand(6),
          )
        }
      }
    } else if (canyon) {
      const sw = Math.ceil(sz / 8)
      pixel(x, y - sz, p.dark, sw, sz)
      pixel(x + sw - 1, y - sz, p.grass, 1, sz)
      for (const dir of [-1, 1]) {
        const sy = y - sz * (dir === 1 ? 0.42 : 0.6)
        pixel(x + sw / 2 + dir * sw * 2, sy - sz * 0.21, p.dark, sw - 1, sz * 0.22)
        pixel(dir === 1 ? x : x - sw * 1.5, sy, p.dark, sw * 3, sw * 0.7)
      }
    } else if (city) {
      pixel(x, y - sz, p.ink, 2, sz)
      pixel(x - 5, y - sz, p.ink, 12, 3)
      pixel(x - 4, y - sz + 3, p.pop, 10, 2)
      glow(x, y - sz, 11, p.pop)
    } else pine(x, y, sz)
  }
  const soil = noise(15, 5, 4)
  function ground(x: number) {
    const t = x / w
    const cliff = 5 * Math.exp(-(((t - 0.77) / 0.095) ** 2)) + 4 * Math.exp(-(((t - 0.19) / 0.085) ** 2))
    return Math.floor(h * (0.944 - 0.19 * Math.abs(t - 0.51) * 2) + soil[x] - cliff * unit)
  }
  for (const [a, b] of [
    [0.003, 0.53],
    [0.06, 0.33],
    [0.12, 0.21],
    [0.91, 0.21],
    [0.96, 0.46],
    [0.995, 0.62],
    [0.038, 0.65],
    [0.884, 0.115],
  ]) {
    const x = Math.floor(w * a)
    plant(x, ground(x) + 3, Math.round(h * b * (canyon ? 0.57 : 1)))
  }
  for (let x = 0; x < w; x++) {
    const y = ground(x)
    pixel(x, y, p.ink, 1, h - y)
    pixel(x, y, p.dark, 1, rand(8) + 6)
    pixel(x, y, p.leaf, 1, rand(6) + 2)
    pixel(x, y - 1, p.grass, 1, rand(4) + 2)
    pixel(x, y - rand(3), p.lime, 1, rand(2) + 1)
    if (rand(4) === 0) pixel(x, y + 7 + rand(16), p.leaf, rand(3) + 1, 2)
    if (!canyon && rand(6) === 0) {
      const stem = rand(5) + 2
      pixel(x, y - stem, pick(p.leaf, p.lime), 1, stem)
      pixel(x - 1, y - stem, pick(p.flower, p.pop, p.white), rand(2) + 1, 2)
    }
  }
  for (let i = 0; i < 185; i++) {
    const x = rand(w),
      y = Math.round(ground(x) + rnd() * h * 0.18)
    const color = pick(p.ink, p.leaf, p.dark)
    ball(x, y, rand(6) + 2, rand(4) + 2, color)
    pixel(x - 2, y - 3, p.grass, 3)
    if (rand(3) === 0) pixel(x, y - 3, pick(p.pop, p.lime, p.flower), 2, 2)
  }
  const anchors = [0.206, 0.785].map((t) => {
    const x = Math.round(w * t)
    return { x, y: ground(x) + 1 }
  })
  return { canvas, anchors }
}
