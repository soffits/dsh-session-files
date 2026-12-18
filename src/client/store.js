const LIST_ROUTE = 'api/session-files/list'
const EVENTS_ROUTE = 'api/session-files/events'

export function createFilesStore({ base, fetch: fetchImpl = (...args) => globalThis.fetch(...args), EventSource: Source = globalThis.EventSource }) {
  let snapshot = {}
  const listeners = new Set()
  const pending = new Map()
  let stream
  let streamFailed = false

  function publish(sessionId, entry) {
    snapshot = { ...snapshot, [sessionId]: entry }
    for (const listener of [...listeners]) listener()
  }

  function load(sessionId) {
    const running = pending.get(sessionId)
    if (running !== undefined) return running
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
      .finally(() => pending.delete(sessionId))
    pending.set(sessionId, task)
    return task
  }

  function follow() {
    if (stream !== undefined || Source === undefined) return
    stream = new Source(new URL(EVENTS_ROUTE, base).href, { withCredentials: true })
    stream.onmessage = (message) => {
      let data
      try {
        data = JSON.parse(message.data)
      } catch {
        return
      }
      for (const sessionId of Array.isArray(data?.sessions) ? data.sessions : []) {
        if (snapshot[sessionId] !== undefined) void load(sessionId)
      }
    }
    stream.onerror = () => { streamFailed = true }
    stream.onopen = () => {
      if (!streamFailed) return
      streamFailed = false
      for (const sessionId of Object.keys(snapshot)) void load(sessionId)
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
      return load(sessionId)
    },
    dispose() {
      stream?.close()
      stream = undefined
      listeners.clear()
    },
  }
}
