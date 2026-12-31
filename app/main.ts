import { icon } from './icons'
import { History, defaults, fonts, formats, normalize, scenes, cast, type Design } from './model'
import { render, preview, type Bounds } from './render'
import { terrain } from './landscape'
import { sprite } from './sprites'

const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const button = (id: string) => get<HTMLButtonElement>('#' + id)
const input = (id: string) => get<HTMLInputElement>('#' + id)
const canvas = get<HTMLCanvasElement>('#banner')
const active = 'digger.current.v1',
  collection = 'digger.library.v1'
let bounds: Bounds | undefined
let timeout = 0
function toast(message: string) {
  const el = get('#toast')
  el.textContent = message
  clearTimeout(timeout)
  timeout = window.setTimeout(() => {
    el.textContent = ''
  }, 2600)
}
function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const history = new History(normalize(read(active)))
const stored = read(collection)
let saved: Design[] = Array.isArray(stored) ? stored.slice(0, 16).map(normalize) : []
for (const el of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  el.innerHTML = icon(el.dataset.icon!)
}

const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role=tab]')]
function showTab(index: number) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index))
    tab.tabIndex = i === index ? 0 : -1
    get('#' + tab.getAttribute('aria-controls')).hidden = i !== index
  })
}
tabs.forEach((tab, i) => {
  tab.onclick = () => showTab(i)
  tab.onkeydown = (e) => {
    const at = (
      { ArrowLeft: (i + 3) % 4, ArrowRight: (i + 1) % 4, Home: 0, End: 3 } as Record<string, number>
    )[e.key]
    if (at === undefined) return
    e.preventDefault()
    showTab(at)
    tabs[at].focus()
  }
})
showTab(0)
button('dimensions').onclick = () => {
  showTab(3)
  tabs[3].focus()
}

function choice(where: string, key: 'scene' | 'character' | 'format', name: string, value: number) {
  const btn = document.createElement('button')
  btn.className = 'choice'
  btn.dataset.choice = key
  btn.value = String(value)
  btn.setAttribute('aria-label', name)
  btn.innerHTML =
    '<span class="sample"><span class="selected">' +
    icon('check') +
    '</span></span><span class="label"></span>'
  btn.lastElementChild!.textContent = name
  btn.onclick = () => change({ [key]: value })
  get(where).append(btn)
  return btn.firstElementChild as HTMLElement
}
scenes.forEach((name, i) => {
  const slot = choice('#landscapes', 'scene', name, i)
  slot.prepend(terrain({ ...defaults, scene: i }, 330, 146).canvas)
})
cast.forEach((name, i) => {
  const slot = choice('#cast', 'character', name, i)
  const face = document.createElement('canvas')
  face.width = 120
  face.height = 80
  sprite(face.getContext('2d')!, i, 60, 67, 3)
  if (i === cast.length - 1) slot.insertAdjacentHTML('afterbegin', icon('x'))
  else slot.prepend(face)
})
formats.forEach(({ w, h, label }, i) => {
  const slot = choice('#formats', 'format', label, i)
  const sample = document.createElement('span')
  sample.style.aspectRatio = w + '/' + h
  sample.textContent = w + ' × ' + h
  slot.prepend(sample)
})
const select = get<HTMLSelectElement>('select')
fonts.forEach((name, i) => select.add(new Option(name, String(i))))
const fields = [...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-key]')]
type Key = keyof Design
fields.forEach((el) => {
  const key = el.dataset.key as Key
  const edit = () => {
    const value =
      el instanceof HTMLSelectElement
        ? el.selectedIndex
        : el.type === 'checkbox'
          ? el.checked
          : el.type === 'range'
            ? Number(el.value)
            : el.value
    change({ [key]: value }, ['checkbox', 'select-one'].includes(el.type) ? '' : key, el)
  }
  el.addEventListener('input', edit)
  el.addEventListener('change', () => history.endGroup())
  el.addEventListener('blur', () => history.endGroup())
})
const seed = input('seed')
seed.onchange = () => {
  change({ seed: seed.value === '' ? history.current.seed : Number(seed.value) })
  seed.value = String(history.current.seed)
}
seed.onkeydown = (e) => {
  if (e.key === 'Enter') seed.blur()
}
function paint(skip?: HTMLElement) {
  const d = history.current
  bounds = render(canvas, d)
  const { w, h } = formats[d.format]
  get('#rename span').textContent = d.name
  get('#dimensions span').textContent = w + ' × ' + h + ' px'
  button('undo').disabled = !history.canUndo
  button('redo').disabled = !history.canRedo
  if (document.activeElement !== seed) seed.value = String(d.seed)
  document.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(d[btn.dataset.choice as Key] === Number(btn.value)))
  })
  fields.forEach((el) => {
    const value = d[el.dataset.key as Key]
    if (el !== skip) {
      if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = Boolean(value)
      else el.value = String(value)
    }
    if (el.type === 'range') el.nextElementSibling!.textContent = value + '%'
  })
  const ok = write(active, d)
  const status = get('#save-status')
  status.textContent = ok ? 'Saved on this device' : 'Session only · Storage unavailable'
  if (ok) status.insertAdjacentHTML('afterbegin', icon('check'))
}
function change(patch: Partial<Design>, group = '', skip?: HTMLElement) {
  history.change(patch, group)
  paint(skip)
}
const rename = input('new-name')
button('rename').onclick = () => {
  rename.value = history.current.name
  button('rename').hidden = true
  rename.hidden = false
  rename.focus()
  rename.select()
}
rename.onkeydown = (e) => {
  if (e.key === 'Escape') rename.value = history.current.name
  if (e.key === 'Escape' || e.key === 'Enter') rename.blur()
}
rename.onblur = () => {
  rename.hidden = true
  button('rename').hidden = false
  change({ name: rename.value })
}
function travel(back: boolean) {
  if (back) history.undo()
  else history.redo()
  paint()
}
button('undo').onclick = () => travel(true)
button('redo').onclick = () => travel(false)
button('center').onclick = () => change({ x: 50, y: 50 })
button('reset').onclick = () => {
  change(defaults)
  toast('Starter design restored. Undo to go back.')
}
function another(n: number, count: number) {
  return (n + 1 + Math.floor(Math.random() * (count - 1))) % count
}
const newSeed = () => another(history.current.seed - 1, 99999) + 1
button('roll').onclick = () => change({ seed: newSeed() })
button('shuffle').onclick = () =>
  change({
    scene: another(history.current.scene, scenes.length),
    character:
      history.current.character === cast.length - 1
        ? Math.floor(Math.random() * (cast.length - 1))
        : another(history.current.character, cast.length - 1),
    seed: newSeed(),
  })
window.addEventListener('keydown', (event) => {
  if (
    document.querySelector('dialog[open]') ||
    (event.target instanceof HTMLElement && event.target.matches('input,select,textarea'))
  )
    return
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === 'z' || key === 'y') {
    event.preventDefault()
    travel(key === 'z' && !event.shiftKey)
  }
})

let drag: { startX: number; startY: number; x: number; y: number; id: number } | undefined
function hit(e: PointerEvent) {
  if (!bounds) return false
  const b = canvas.getBoundingClientRect()
  const x = ((e.clientX - b.left) / b.width) * canvas.width,
    y = ((e.clientY - b.top) / b.height) * canvas.height
  return (
    x >= bounds.x - 12 &&
    x <= bounds.x + bounds.width + 12 &&
    y >= bounds.y - 12 &&
    y <= bounds.y + bounds.height + 12
  )
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || !hit(e) || !bounds || drag) return
  canvas.setPointerCapture(e.pointerId)
  drag = {
    startX: e.clientX,
    startY: e.clientY,
    x: ((bounds.x + bounds.width / 2) * 100) / canvas.width,
    y: ((bounds.y + bounds.height / 2) * 100) / canvas.height,
    id: e.pointerId,
  }
}
canvas.onpointermove = (e) => {
  canvas.style.cursor = drag ? 'grabbing' : hit(e) ? 'grab' : 'default'
  if (drag && drag.id === e.pointerId) {
    change(
      {
        x: drag.x + ((e.clientX - drag.startX) * 100) / canvas.clientWidth,
        y: drag.y + ((e.clientY - drag.startY) * 100) / canvas.clientHeight,
      },
      'drag',
    )
  }
}
canvas.onlostpointercapture = () => {
  drag = undefined
  history.endGroup()
  canvas.style.cursor = ''
}
canvas.onkeydown = (e) => {
  const delta = (
    { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<
      string,
      number[]
    >
  )[e.key]
  if (!delta || !bounds) return
  e.preventDefault()
  const n = e.shiftKey ? 5 : 1
  change(
    {
      x: ((bounds.x + bounds.width / 2) * 100) / canvas.width + delta[0] * n,
      y: ((bounds.y + bounds.height / 2) * 100) / canvas.height + delta[1] * n,
    },
    'arrows',
  )
}
canvas.onkeyup = () => history.endGroup()

document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => dialog.close()
  dialog.onclick = (e) => {
    const r = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      dialog.close()
  }
})
button('expand').onclick = () => {
  const el = get<HTMLCanvasElement>('#lightbox canvas')
  el.width = canvas.width
  el.height = canvas.height
  el.getContext('2d')!.drawImage(canvas, 0, 0)
  get<HTMLDialogElement>('#lightbox').showModal()
}
button('help').onclick = () => get<HTMLDialogElement>('#guide').showModal()
const shelf = get<HTMLDialogElement>('#shelf')
const list = get('#collection')
const snapshot = button('snapshot')
function updateShelf() {
  list.replaceChildren()
  snapshot.disabled = saved.length >= 16
  if (snapshot.disabled) list.textContent = 'All 16 slots are full. Delete a snapshot to free a slot.'
  if (!saved.length) list.textContent = 'No snapshots yet.'
  saved.forEach((d, index) => {
    const row = document.createElement('div'),
      thumb = document.createElement('canvas')
    const open = document.createElement('button'),
      remove = document.createElement('button')
    const title = document.createElement('span')
    preview(thumb, d)
    title.textContent = d.name
    open.className = 'open-design'
    open.append(thumb, title)
    open.onclick = () => {
      change(d)
      shelf.close()
      toast('Snapshot opened')
    }
    remove.innerHTML = icon('trash-2')
    remove.className = 'icon'
    remove.setAttribute('aria-label', 'Delete ' + d.name)
    remove.onclick = () => {
      if (!confirm('Delete this saved snapshot?')) return
      const next = saved.filter((_, i) => index !== i)
      if (write(collection, next)) {
        saved = next
        updateShelf()
      } else list.prepend('Could not update storage. ')
    }
    row.append(open, remove)
    list.append(row)
  })
}
button('library').onclick = () => {
  updateShelf()
  shelf.showModal()
}
snapshot.onclick = () => {
  const next = [history.current, ...saved]
  if (!write(collection, next)) {
    list.textContent = 'Storage unavailable. Export a PNG to save an image.'
    return
  }
  saved = next
  updateShelf()
}
button('export').onclick = () => {
  const name = history.current.name.replace(/[\\/:*?"<>|]/g, '-').replace(/[. ]+$/g, '') || 'Digger'
  canvas.toBlob((blob) => {
    if (!blob) {
      toast('Unable to create the image. Try again.')
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name + '.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    toast('PNG exported')
  }, 'image/png')
}

paint()
Promise.allSettled(fonts.map((font) => document.fonts.load('32px "' + font + '"'))).then(() => paint())
