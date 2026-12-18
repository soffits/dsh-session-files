const LIST_ROUTE = 'api/session-files/list'
const EVENTS_ROUTE = 'api/session-files/events'
const CLOSED = 2
const MAX_RETRY_SECONDS = 30

export function retryDelay(attempt, random = Math.random) {
  return Math.min(MAX_RETRY_SECONDS, 2 ** attempt) * (0.8 + random() * 0.4) * 1000
}

export function createFilesStore({
  base,
  fetch: fetchImpl = (...args) => globalThis.fetch(...args),
  EventSource: Source = globalThis.EventSource,
  setTimeout: later = (...args) => globalThis.setTimeout(...args),
  clearTimeout: cancel = (...args) => globalThis.clearTimeout(...args),
}) {
  let snapshot = {}
  const listeners = new Set()
  const pending = new Map()
  const outdated = new Set()
  let stream
  let streamFailed = false
  let attempt = 0
  let retryTimer
  let disposed = false

  function publish(sessionId, entry) {
    snapshot = { ...snapshot, [sessionId]: entry }
    for (const listener of [...listeners]) listener()
  }

  function load(sessionId, { fresh = false } = {}) {
    const running = pending.get(sessionId)
    if (running !== undefined) {
      if (fresh) outdated.add(sessionId)
      return running
    }
    const current = snapshot[sessionId]
    if (current === undefined || current.status === 'error') publish(sessionId, { status: 'loading', items: current?.items ?? [] })
    const url = new URL(LIST_ROUTE, base)
    url.searchParams.set('sessionId', sessionId)
    const task = fetchImpl(url, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const body = await response.json()
        const entry = { status: 'ready', items: Array.isArray(body.items) ? body.items : [] }
        publish(sessionId, entry)
        return entry
      })
      .catch(() => {
        const entry = { status: 'error', items: snapshot[sessionId]?.items ?? [] }
        publish(sessionId, entry)
        return entry
      })
      .finally(() => {
        pending.delete(sessionId)
        if (outdated.delete(sessionId)) void load(sessionId)
      })
    pending.set(sessionId, task)
    return task
  }

  function follow() {
    if (disposed || stream !== undefined || retryTimer !== undefined || Source === undefined) return
    const source = new Source(new URL(EVENTS_ROUTE, base).href, { withCredentials: true })
    stream = source
    source.onmessage = (message) => {
      let data
      try {
        data = JSON.parse(message.data)
      } catch {
        return
      }
      for (const sessionId of Array.isArray(data?.sessions) ? data.sessions : []) {
        if (snapshot[sessionId] !== undefined) void load(sessionId, { fresh: true })
      }
    }
    source.onerror = () => {
      streamFailed = true
      if (source.readyState !== CLOSED || stream !== source) return
      source.close()
      stream = undefined
      retryTimer = later(() => {
        retryTimer = undefined
        follow()
      }, retryDelay(attempt++))
    }
    source.onopen = () => {
      attempt = 0
      if (!streamFailed) return
      streamFailed = false
      for (const sessionId of Object.keys(snapshot)) void load(sessionId, { fresh: true })
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    ensure(sessionId) {
      follow()
      const current = snapshot[sessionId]
      if (current?.status === 'ready') return Promise.resolve(current)
      return load(sessionId)
    },
    reload(sessionId) {
      follow()
      return load(sessionId, { fresh: true })
    },
    dispose() {
      disposed = true
      if (retryTimer !== undefined) cancel(retryTimer)
      retryTimer = undefined
      stream?.close()
      stream = undefined
      listeners.clear()
    },
  }
}
