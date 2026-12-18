import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { sessionFileAddress } from '../src/client/address.js'
import { createFilesStore } from '../src/client/store.js'
import { timeFormatter } from '../src/client/time.js'

const source = await readFile(fileURLToPath(new URL('../client.js', import.meta.url)), 'utf8')

function load({ items = [] } = {}) {
  const registered = { tabs: [], slots: [], menus: [], opened: [], resources: [] }
  let factory
  globalThis.window = { __ModuleLoader__: { load: ({ factory: created }) => { factory = created } } }
  globalThis.document = {
    baseURI: 'https://dsh.example/app/',
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ remove() {} }),
  }
  globalThis.fetch = async url => ({ ok: true, json: async () => ({ sessionId: new URL(url).searchParams.get('sessionId'), items }) })
  globalThis.EventSource = class { close() {} }
  new Function(source)()
  const ctx = {
    effect(fn) { fn() },
    locale: { register: () => () => {}, bind: () => (key, params) => params === undefined ? key : `${key}:${JSON.stringify(params)}` },
    slots: {
      inject(name, create) { registered.slots.push({ name, ...create() }) },
      register(definition, component) { return { ...definition, component } },
    },
    sidebarRightTabs: { register(definition) { registered.tabs.push(definition); return () => {} } },
    sidebarRight: { openTab(kind) { registered.opened.push(kind) }, openResource(address) { registered.resources.push(address) } },
    contextMenus: { register(contribution) { registered.menus.push(contribution); return () => {} } },
  }
  const plugin = factory((id) => {
    if (id === 'react') return { createElement: () => null, useEffect() {}, useSyncExternalStore: (_s, get) => get() }
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return { FileTypeIcon() {}, IconPaperclipOutlineRegular() {}, fileExtension: name => name.split('.').pop() }
    throw new Error(`unexpected module ${id}`)
  })
  plugin.apply(ctx)
  return { plugin, registered }
}

test('the browser half registers a sidebar tab type, its body and a session header item', () => {
  const { plugin, registered } = load()
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'contextMenus'])
  assert.equal(registered.tabs.length, 1)
  assert.equal(registered.tabs[0].kind, 'session-files')
  assert.equal(registered.tabs[0].priority, 'extension')
  assert.deepEqual(registered.slots.map(slot => slot.name), ['sidebar.right.pane.tab', 'contextMenu.icon'])
  assert.equal(registered.slots[0].key, registered.tabs[0].id)
  assert.equal(registered.menus.length, 1)
  assert.equal(registered.menus[0].target, 'sessionHeader')
})

test('the header item is left out while a session has no files', async () => {
  const { registered } = load()
  assert.deepEqual(await registered.menus[0].resolve({ sessionId: 's-empty' }), [])
})

test('the header item counts the files and opens the tab; the body opens files in the preview', async () => {
  const { registered } = load({ items: [{ key: 'path:/w/a b.md', name: 'a b.md', path: '/w/a b.md', time: 1 }] })
  const [action] = await registered.menus[0].resolve({ sessionId: 's1' })
  assert.equal(action.label, 'menu.open:{"count":1}')
  action.run()
  assert.deepEqual(registered.opened, ['session-files'])
  const face = registered.slots[0].inject('s1')
  face.openFile('s1', '/w/a b.md')
  face.openFile('s1', undefined)
  assert.deepEqual(registered.resources, ['dsh-resource://file/session/s1//w/a%20b.md'])
})

test('file addresses match the form DSH builds for chat links', () => {
  assert.equal(sessionFileAddress('session-1', '/home/u/r:1.html'), 'dsh-resource://file/session/session-1//home/u/r:1.html')
  assert.equal(sessionFileAddress('s', 'C:\\Users\\u\\a.md'), 'dsh-resource://file/session/s/C:/Users/u/a.md')
})

test('the store reloads a shown session when the host says it changed, and after a lost stream', async () => {
  const calls = []
  let source
  class FakeSource {
    constructor(url) { this.url = url; source = this }
    close() {}
  }
  const store = createFilesStore({
    base: 'https://dsh.example/app/',
    fetch: async (url) => { calls.push(url.searchParams.get('sessionId')); return { ok: true, json: async () => ({ items: [] }) } },
    EventSource: FakeSource,
  })
  await store.ensure('s1')
  await store.ensure('s1')
  assert.deepEqual(calls, ['s1'])
  assert.equal(source.url, 'https://dsh.example/app/api/session-files/events')
  source.onmessage({ data: JSON.stringify({ type: 'change', sessions: ['s1', 'other'] }) })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(calls, ['s1', 's1'])
  source.onopen()
  source.onerror()
  source.onopen()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(calls, ['s1', 's1', 's1'])
})

test('a stream the browser gave up on is opened again and the shown sessions reload', async () => {
  const calls = []
  const sources = []
  const timers = []
  class FakeSource {
    constructor(url) { this.url = url; this.readyState = 0; sources.push(this) }
    close() { this.readyState = 2 }
  }
  const store = createFilesStore({
    base: 'https://dsh.example/app/',
    fetch: async (url) => { calls.push(url.searchParams.get('sessionId')); return { ok: true, json: async () => ({ items: [] }) } },
    EventSource: FakeSource,
    setTimeout: (run, ms) => { timers.push({ run, ms }); return timers.length },
    clearTimeout: () => {},
  })
  await store.ensure('s1')
  sources[0].onopen()
  sources[0].readyState = 2
  sources[0].onerror()
  assert.equal(sources.length, 1)
  assert.equal(timers.length, 1)
  assert.ok(timers[0].ms >= 800 && timers[0].ms <= 1200)
  await store.ensure('s1')
  assert.equal(sources.length, 1)
  timers[0].run()
  assert.equal(sources.length, 2)
  sources[1].onopen()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(calls, ['s1', 's1'])
  store.dispose()
})

test('a change that lands while its session is loading loads it once more', async () => {
  const calls = []
  let source
  let answer
  class FakeSource {
    constructor() { source = this }
    close() {}
  }
  const store = createFilesStore({
    base: 'https://dsh.example/app/',
    fetch: (url) => {
      calls.push(url.searchParams.get('sessionId'))
      return new Promise((resolve) => { answer = () => resolve({ ok: true, json: async () => ({ items: [] }) }) })
    },
    EventSource: FakeSource,
  })
  const first = store.ensure('s1')
  source.onmessage({ data: JSON.stringify({ type: 'change', sessions: ['s1'] }) })
  assert.deepEqual(calls, ['s1'])
  answer()
  await first
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(calls, ['s1', 's1'])
})

test('a failed list read shows as an error that a retry clears', async () => {
  let ok = false
  const store = createFilesStore({
    base: 'https://dsh.example/',
    fetch: async () => ({ ok, status: 500, json: async () => ({ items: [{ key: 'k' }] }) }),
    EventSource: undefined,
  })
  assert.equal((await store.ensure('s')).status, 'error')
  ok = true
  assert.equal((await store.ensure('s')).status, 'ready')
})

test('times show the clock today, the day this year, and the full date before', () => {
  const now = () => new Date(2026, 11, 18, 15, 0)
  const format = timeFormatter('en-US', now)
  assert.equal(format(new Date(2026, 11, 18, 9, 5).getTime()).text, '9:05 AM')
  assert.equal(format(new Date(2026, 2, 3, 9, 5).getTime()).text, 'Mar 3')
  assert.equal(format(new Date(2025, 2, 3).getTime()).text, 'Mar 3, 2025')
  assert.equal(format(undefined), undefined)
})
