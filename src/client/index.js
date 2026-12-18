import { IconPaperclipOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { sessionFileAddress } from './address.js'
import { SentFilesTab } from './list.js'
import { CSS, STYLE_ID } from './look.js'
import { createFilesStore } from './store.js'
import { NS, en, zh } from './words.js'

const TAB_ID = '@soffits/dsh-session-files'
const KIND = 'session-files'
const ICON_KEY = 'session-files.open'

export const inject = ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'contextMenus']

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'session-files: dictionaries')
  const t = ctx.locale.bind(NS)

  ctx.effect(() => {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return () => {}
    const tag = document.createElement('style')
    tag.id = STYLE_ID
    tag.textContent = CSS
    document.head.appendChild(tag)
    return () => tag.remove()
  }, 'session-files: styles')

  const store = createFilesStore({ base: document.baseURI })
  ctx.effect(() => () => store.dispose(), 'session-files: store')

  const openFile = (sessionId, path) => {
    if (typeof path === 'string') ctx.sidebarRight.openResource(sessionFileAddress(sessionId, path))
  }

  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: TAB_ID,
    kind: KIND,
    priority: 'extension',
    title: () => t('title'),
    guide: [{
      id: 'sent-files',
      order: 15,
      title: () => t('title'),
      description: () => t('guide.description'),
      icon: IconPaperclipOutlineRegular,
    }],
  }), 'session-files: tab type')

  ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: TAB_ID,
    locale: NS,
    inject: sessionId => ({ t, sessionId, store, openFile }),
  }, SentFilesTab))

  ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key: ICON_KEY }, IconPaperclipOutlineRegular))

  ctx.effect(() => ctx.contextMenus.register({
    id: 'session-files.open',
    target: 'sessionHeader',
    order: 50,
    observe: () => [store, ctx.locale],
    resolve: async ({ sessionId }) => {
      const entry = await store.ensure(sessionId)
      const count = entry.items.length
      if (count === 0) return []
      return [{
        id: 'open',
        label: t('menu.open', { count }),
        icon: { key: ICON_KEY },
        run: () => { ctx.sidebarRight.openTab(KIND) },
      }]
    },
  }), 'session-files: header menu')
}
