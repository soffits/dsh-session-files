import { collectFiles } from './collect.js'

const KEPT_SESSIONS = 32

export function createSessionFiles({ sessionQuery, workspaceFiles, attachmentPath }) {
  const cache = new Map()

  async function collected(sessionId) {
    let entry = cache.get(sessionId)
    if (entry === undefined) {
      entry = sessionQuery.readSession(sessionId).then(({ session, events }) => collectFiles(events, {
        cwd: session?.cwd,
        attachmentPath: block => attachmentPath(block),
      }))
      entry.catch(() => { if (cache.get(sessionId) === entry) cache.delete(sessionId) })
    } else {
      cache.delete(sessionId)
    }
    cache.set(sessionId, entry)
    while (cache.size > KEPT_SESSIONS) cache.delete(cache.keys().next().value)
    return entry
  }

  async function presence(sessionId, items, signal) {
    if (workspaceFiles === undefined || items.every(item => item.path === undefined)) return items
    let scope
    try {
      scope = await workspaceFiles.scopeOf(sessionId, signal)
    } catch {
      return items
    }
    if (scope === undefined) return items
    return Promise.all(items.map(async (item) => {
      if (item.path === undefined) return { ...item, missing: true }
      try {
        await workspaceFiles.stat(scope, scope.roots === undefined ? item.path : { path: item.path }, signal)
        return item
      } catch (error) {
        return isMissing(error) ? { ...item, missing: true } : item
      }
    }))
  }

  return {
    async list(sessionId, signal) {
      const items = await collected(sessionId)
      signal?.throwIfAborted()
      return presence(sessionId, items, signal)
    },
    invalidate(sessionId) {
      cache.delete(sessionId)
    },
    clear() {
      cache.clear()
    },
  }
}

function isMissing(error) {
  const code = error?.code
  return code === 'workspace-file/not-found' || code === 'workspace-file/not-regular-file'
    || code === 'ENOENT' || code === 'ENOTDIR' || code === 'FS_NOT_FOUND'
}

export function isNotFound(error) {
  const code = error?.code
  return code === 'session/not-found' || code === 'SESSION_QUERY_SESSION_NOT_FOUND'
}
