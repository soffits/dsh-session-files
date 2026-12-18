import { createElement as h, useEffect, useSyncExternalStore } from 'react'
import { FileTypeIcon, IconPaperclipOutlineRegular, fileExtension } from '@deepseek-ai/dsh-client-ui-primitives'
import { timeFormatter } from './time.js'

export function SentFilesTab({ t, sessionId, store, openFile }) {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const entry = sessionId === undefined ? undefined : snapshot[sessionId]
  useEffect(() => {
    if (sessionId !== undefined) void store.ensure(sessionId)
  }, [sessionId, store])
  const items = entry?.items ?? []
  if (items.length === 0) {
    if (entry === undefined || entry.status === 'loading') return h('section', { className: 'dsf-page', 'aria-busy': true, 'aria-label': t('title') })
    return h('section', { className: 'dsf-page', 'aria-label': t('title') },
      h('div', { className: 'dsf-state', role: 'status' },
        h(IconPaperclipOutlineRegular, { size: 20 }),
        entry.status === 'error'
          ? h('span', null, t('list.error'))
          : h('span', null, t('list.empty')),
        entry.status === 'error' && h('button', { type: 'button', className: 'dsf-retry', onClick: () => { void store.reload(sessionId) } }, t('list.retry'))))
  }
  const format = timeFormatter(t('time.locale'))
  return h('section', { className: 'dsf-page', 'aria-label': t('title') },
    h('ul', { className: 'dsf-list', 'aria-label': t('list.label') },
      items.map(item => h(FileRow, { key: item.key, item, t, format, onOpen: () => openFile(sessionId, item.path) }))))
}

function FileRow({ item, t, format, onOpen }) {
  const missing = item.missing === true || typeof item.path !== 'string'
  const kind = fileExtension(item.name).toUpperCase() || t('item.file')
  const note = missing ? t('item.missing') : item.note ?? kind
  const when = format(item.time)
  return h('li', { className: 'dsf-item' },
    h('button', {
      type: 'button',
      className: 'dsf-row',
      disabled: missing,
      title: item.path ?? item.name,
      'aria-label': t('item.open', { name: item.name }),
      onClick: onOpen,
    },
    h('span', { className: 'dsf-icon', 'aria-hidden': true }, h(FileTypeIcon, { path: item.name, size: 20 })),
    h('span', { className: 'dsf-body' },
      h('span', { className: 'dsf-line' },
        h('span', { className: 'dsf-name' }, item.name),
        when !== undefined && h('time', { className: 'dsf-time', dateTime: when.iso }, when.text)),
      h('span', { className: 'dsf-note' }, note))))
}
