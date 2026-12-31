import { terrain } from './landscape'
import { sprite } from './sprites'
import { type Design, formats, fonts } from './model'

let cached: { key: string; image: ReturnType<typeof terrain> } | undefined
export type Bounds = { x: number; y: number; width: number; height: number }

// Preview and export share the same backing store. Text is composed at the
// output resolution while the landscape scales up in discrete pixel steps.
export function render(el: HTMLCanvasElement, design: Design): Bounds | undefined {
  const d = design
  const { w, h, scale } = formats[d.format]
  const width = Math.round(w / scale),
    height = Math.round(h / scale)
  const key = [d.seed, d.scene, d.clouds, d.stars, d.format].join('/')
  if (cached?.key !== key) cached = { key, image: terrain(d, width, height) }
  const { canvas, anchors } = cached.image
  if (el.width !== w || el.height !== h) {
    el.width = w
    el.height = h
  }
  const ctx = el.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(canvas, 0, 0, w, h)
  const anchor = anchors[d.left ? 0 : 1]
  sprite(
    ctx,
    d.character,
    (anchor.x * w) / width,
    (anchor.y * h) / height,
    ((w / 300) * d.scale) / 100,
    d.left,
  )

  const title = d.title.trim(),
    subtitle = d.subtitle.trim()
  if (!d.showText || (!title && !subtitle)) return
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  type Row = { text: string; font: string; size: number; width: number; height: number; ascent: number }
  const rows: Row[] = []
  function prepare(text: string, font: string, size: number) {
    if (!text) return
    ctx.font = size + 'px "' + font + '", monospace'
    size = Math.floor(size * Math.min(1, (w * 0.92) / ctx.measureText(text).width))
    ctx.font = size + 'px "' + font + '", monospace'
    const m = ctx.measureText(text)
    const ascent = Math.ceil(m.actualBoundingBoxAscent)
    rows.push({
      text,
      font,
      size,
      width: Math.ceil(m.width),
      height: ascent + Math.ceil(m.actualBoundingBoxDescent),
      ascent,
    })
  }
  prepare(title, fonts[d.font], (w * [0.042, 0.066, 0.085][d.font] * d.size) / 100)
  prepare(subtitle, 'VT323', w * 0.026 * Math.min(1.28, d.size / 100))
  const gap = rows.length > 1 ? w * 0.016 : 0
  const blockW = Math.max(...rows.map((r) => r.width))
  const blockH = rows.reduce((n, r) => n + r.height, 0) + gap
  const safe = w * 0.018
  const cx = Math.round(Math.min(w - safe - blockW / 2, Math.max(safe + blockW / 2, (w * d.x) / 100)))
  let y = Math.round(Math.min(h - safe - blockH, Math.max(safe, (h * d.y) / 100 - blockH / 2)))
  const bounds = { x: cx - blockW / 2, y, width: blockW, height: blockH }
  for (const row of rows) {
    ctx.font = row.size + 'px "' + row.font + '", monospace'
    y += row.ascent
    if (d.shadow) {
      const stroke = Math.max(2, Math.round(row.size * 0.075))
      ctx.strokeStyle = '#17243d'
      ctx.lineWidth = stroke * 1.5
      ctx.strokeText(row.text, cx, y + stroke * 1.4)
      ctx.strokeText(row.text, cx, y)
    }
    ctx.fillStyle = d.color
    ctx.fillText(row.text, cx, y)
    y += row.height - row.ascent + gap
  }
  return bounds
}

export function preview(el: HTMLCanvasElement, d: Design) {
  const temp = document.createElement('canvas')
  render(temp, d)
  el.width = 450
  el.height = Math.round((450 * temp.height) / temp.width)
  el.getContext('2d')!.drawImage(temp, 0, 0, el.width, el.height)
}
