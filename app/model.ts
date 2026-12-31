export const scenes = [
  'Alpine Lake',
  'Cherry Vale',
  'Red Canyon',
  'Starfall Bay',
  'Palm Cove',
  'Neon City',
] as const
export const cast = ['Traveler', 'Fox', 'Cat', 'Wizard', 'Robot', 'None'] as const
export const formats = [
  { label: 'Profile banner', w: 1500, h: 500, scale: 3 },
  { label: 'Wide header', w: 1600, h: 400, scale: 3 },
  { label: 'GitHub social preview', w: 1280, h: 640, scale: 3 },
  { label: 'Desktop wallpaper', w: 1920, h: 1080, scale: 4 },
] as const
export const fonts = ['Press Start 2P', 'Silkscreen', 'VT323'] as const
export const defaults = {
  name: 'Untitled banner',
  seed: 2714,
  scene: 0,
  format: 0,
  character: 0,
  title: 'Hello, world!',
  subtitle: 'Welcome to my corner of the internet',
  font: 0,
  size: 100,
  color: '#fffbe4',
  x: 50,
  y: 43,
  left: false,
  scale: 100,
  showText: true,
  clouds: true,
  stars: true,
  shadow: true,
}
export type Design = typeof defaults

export function normalize(raw: unknown): Design {
  if (!raw || typeof raw !== 'object') return { ...defaults }
  const data = raw as Record<string, unknown>
  function number(key: keyof Design, lo: number, hi: number) {
    const v = data[key]
    return typeof v === 'number' && Number.isFinite(v)
      ? Math.min(hi, Math.max(lo, Math.round(v)))
      : (defaults[key] as number)
  }
  function string(key: keyof Design, limit: number) {
    const v = data[key]
    return typeof v === 'string' ? v.replace(/[\n\r\t]/g, ' ').slice(0, limit) : String(defaults[key])
  }
  const settings = { ...defaults }
  for (const k of ['left', 'showText', 'clouds', 'stars', 'shadow'] as const) {
    const val = data[k]
    if (typeof val === 'boolean') settings[k] = val
  }
  return {
    ...settings,
    name: string('name', 46).trim() || defaults.name,
    title: string('title', 42),
    subtitle: string('subtitle', 77),
    color:
      typeof data.color === 'string' && /^#[0-9a-f]{6}$/i.test(data.color) ? data.color : defaults.color,
    seed: number('seed', 1, 99999),
    scene: number('scene', 0, scenes.length - 1),
    format: number('format', 0, formats.length - 1),
    character: number('character', 0, cast.length - 1),
    font: number('font', 0, fonts.length - 1),
    size: number('size', 50, 170),
    x: number('x', 0, 100),
    y: number('y', 0, 100),
    scale: number('scale', 70, 160),
  }
}

export class History {
  private previous: Design[] = []
  private next: Design[] = []
  private group = ''
  constructor(public current: Design) {}
  get canUndo() {
    return this.previous.length > 0
  }
  get canRedo() {
    return this.next.length > 0
  }
  endGroup() {
    this.group = ''
  }
  change(patch: Partial<Design>, group = '') {
    const next = normalize({ ...this.current, ...patch })
    if (JSON.stringify(next) === JSON.stringify(this.current)) return
    if (group === '' || group !== this.group) {
      this.previous.push(this.current)
      if (this.previous.length > 80) this.previous.shift()
    }
    this.group = group
    this.next.length = 0
    this.current = next
  }
  undo() {
    if (!this.canUndo) return
    this.endGroup()
    this.next.push(this.current)
    this.current = this.previous.pop()!
  }
  redo() {
    if (!this.canRedo) return
    this.endGroup()
    this.previous.push(this.current)
    this.current = this.next.pop()!
  }
}
