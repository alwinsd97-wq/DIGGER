import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const html = readFileSync(new URL('../dist/index.html', import.meta.url))
const origin = 'http://127.0.0.1:4321/'
let browser
before(async () => {
  const executablePath =
    process.env.CHROMIUM_PATH || ['/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
})
after(() => browser?.close())

async function openEditor(t, init) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 920 } })
  const errors = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (err) => errors.push(err.message))
  // Serve only the bundled document. Any external dependency fails the test.
  await page.route('**/*', (route) => {
    if (route.request().url() === origin && route.request().resourceType() === 'document') {
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
    }
    errors.push(route.request().url())
    return route.abort()
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  if (init) await page.addInitScript(init)
  await page.goto(origin)
  await ready(page)
  return page
}

async function ready(page) {
  await page.locator('#landscapes button').first().waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  assert.equal(
    await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').length),
    4,
  )
}
const current = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('digger.current.v1')))
const png = (page) => page.locator('#banner').evaluate((canvas) => canvas.toDataURL().split(',')[1])
const click = (page, name) => page.getByRole('button', { name, exact: true }).click()

test('each scene draws distinct pixels and a seed reproduces a landscape', async (t) => {
  const page = await openEditor(t)
  const originals = new Set()
  for (const name of [
    'Alpine Lake',
    'Cherry Vale',
    'Red Canyon',
    'Starfall Bay',
    'Palm Cove',
    'Neon City',
  ]) {
    await click(page, name)
    originals.add(await png(page))
  }
  assert.equal(originals.size, 6)
  const previous = await png(page)
  await page.click('#roll')
  assert.notEqual((await current(page)).seed, 2714)
  assert.ok(previous !== (await png(page)))
  await page.fill('#seed', '2714')
  await page.press('#seed', 'Enter')
  assert.ok(previous === (await png(page)))
  for (const [value, expected] of [
    ['0', '1'],
    ['999999', '99999'],
    ['', '99999'],
  ]) {
    await page.fill('#seed', value)
    await page.press('#seed', 'Enter')
    assert.equal(await page.inputValue('#seed'), expected)
  }
  for (const key of ['clouds', 'stars']) {
    const before = await png(page)
    await page.click('[data-key=' + key + ']')
    assert.equal((await current(page))[key], false)
    assert.ok(before !== (await png(page)))
  }
})

test('character, text, drag and keyboard changes respect undo and redo', async (t) => {
  const page = await openEditor(t)
  await page.press('#tab-scene', 'ArrowRight')
  const characters = new Set()
  for (const name of ['Traveler', 'Fox', 'Cat', 'Wizard', 'Robot', 'None']) {
    await click(page, name)
    characters.add(await png(page))
  }
  assert.equal(characters.size, 6)
  await click(page, 'Fox')
  await page.click('[data-key=left]')
  await page.press('[data-key=scale]', 'ArrowRight')
  assert.equal((await current(page)).scale, 110)
  await page.click('#tab-words')
  await page.fill('[data-key=title]', 'Pixel trip')
  await page.fill('[data-key=subtitle]', 'Into the valley')
  await page.selectOption('select', '1')
  const styled = await png(page)
  await page.click('[data-key=showText]')
  assert.ok(styled !== (await png(page)))
  await page.click('#undo')
  assert.ok(styled === (await png(page)))
  const before = await current(page)
  const box = await page.locator('#banner').boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + 0.43 * box.height
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 90, y + 58, { steps: 8 })
  await page.mouse.up()
  const moved = await current(page)
  assert.ok(moved.x > before.x && moved.y > before.y)
  await page.keyboard.press('Control+z')
  assert.deepEqual(await current(page), before)
  await page.keyboard.press('Control+Shift+z')
  assert.deepEqual(await current(page), moved)
  await page.press('#banner', 'Shift+ArrowLeft')
  assert.equal((await current(page)).x, moved.x - 5)
  await page.click('#center')
  assert.equal((await current(page)).y, 50)
})

test('the design and independent snapshots survive reload, open and delete', async (t) => {
  const page = await openEditor(t)
  await page.click('#rename')
  await page.keyboard.type('Dawn')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#name'), 'Dawn')
  await page.click('#library')
  await page.click('#snapshot')
  await page.keyboard.press('Escape')
  const before = await png(page)
  await page.click('#shuffle')
  const shuffled = await png(page)
  assert.ok(shuffled !== before)
  await page.reload()
  await ready(page)
  assert.ok(shuffled === (await png(page)))
  await page.click('#library')
  await page.click('.open-design')
  assert.ok(before === (await png(page)))
  await page.click('#library')
  page.once('dialog', (dialog) => dialog.accept())
  await click(page, 'Delete Dawn')
  assert.equal(await page.locator('.open-design').count(), 0)
  await page.click('#shelf [data-close]')
  await page.click('#reset')
  assert.equal(await page.textContent('#name'), 'Untitled banner')
  await page.click('#undo')
  assert.equal(await page.textContent('#name'), 'Dawn')
})

test('every downloaded PNG exactly matches its full-resolution preview', async (t) => {
  const page = await openEditor(t)
  await page.click('#dimensions')
  for (const [index, [width, height]] of [
    [1500, 500],
    [1600, 400],
    [1280, 640],
    [1920, 1080],
  ].entries()) {
    await page.locator('#formats button').nth(index).click()
    const expected = Buffer.from(await png(page), 'base64')
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')])
    assert.equal(download.suggestedFilename(), 'Untitled banner.png')
    const data = readFileSync(await download.path())
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(data.readUInt32BE(16), width)
    assert.equal(data.readUInt32BE(20), height)
    assert.ok(data.equals(expected), 'export differs from preview')
  }
})

test('tabs fit small screens and preview and help dialogs close', async (t) => {
  const page = await openEditor(t)
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 720 })
    for (const tab of ['scene', 'person', 'words', 'size']) {
      await page.click('#tab-' + tab)
      assert.equal(await page.locator('#' + tab).isVisible(), true)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, tab)
    }
  }
  for (const [id, dialog] of [
    ['expand', 'lightbox'],
    ['help', 'guide'],
  ]) {
    await page.click('#' + id)
    assert.equal(await page.locator('#' + dialog).isVisible(), true)
    await page.click('#' + dialog + ' [data-close]')
    assert.equal(await page.locator('#' + dialog).isVisible(), false)
  }
})

test('invalid saved settings recover and unavailable storage does not block edits', async (t) => {
  const page = await openEditor(t, () => {
    localStorage.setItem('digger.library.v1', '{')
    localStorage.setItem(
      'digger.current.v1',
      JSON.stringify({ scene: 54321, size: -20, title: 123, color: 'invalid' }),
    )
  })
  const design = await current(page)
  assert.equal(design.scene, 5)
  assert.equal(design.title, 'Hello, world!')
  assert.equal(design.size, 50)
  assert.equal(design.color, '#fffbe4')
  const blocked = await openEditor(t, () => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('Storage disabled')
      },
    })
  })
  const before = await png(blocked)
  await blocked.click('#shuffle')
  assert.ok(before !== (await png(blocked)))
  assert.match(await blocked.textContent('#save-status'), /Session only/)
  await blocked.click('#library')
  await blocked.click('#snapshot')
  assert.match(await blocked.textContent('#collection'), /Storage unavailable/)
})
