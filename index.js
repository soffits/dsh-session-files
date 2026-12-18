import { homedir } from 'node:os'
import { join } from 'node:path'
import { createEventStreams, createNotices } from '@soffits/dsh-plugin-sdk/host'
import { createAttachmentPaths } from './src/attachments.js'
import { isRelevantEvent } from './src/collect.js'
import { EVENTS_PATH, LIST_PATH } from './src/routes.js'
import { createSessionFiles, isNotFound } from './src/service.js'

export const name = 'dsh-session-files'
export const inject = ['connection', 'sessionQuery']

const NO_STORE = { 'cache-control': 'no-store' }

export function apply(ctx) {
  const logger = ctx.logger('session-files')
  const fs = ctx.get('fs')
  const files = createSessionFiles({
    sessionQuery: ctx.sessionQuery,
    workspaceFiles: ctx.get('workspaceFiles'),
    attachmentPath: createAttachmentPaths({
      attachments: ctx.get('attachments'),
      cacheDir: join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'cache', 'session-files'),
      toProcessPath: host => fs?.processPathFromHostPath?.(host) ?? host,
      warn: message => logger.warn(message),
    }),
  })
  const notices = createNotices({ settleMs: 250 })
  const streams = createEventStreams()
  ctx.effect(() => () => {
    streams.close()
    notices.close()
    files.clear()
  })

  ctx.on('session/event', (session, event) => {
    if (!isRelevantEvent(event)) return
    files.invalidate(session.id)
    notices.notify(session.id)
  })

  ctx.connection.fetch.register({
    path: LIST_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const sessionId = new URL(request.url).searchParams.get('sessionId')
      if (!sessionId) return Response.json({ error: 'sessionId is required.' }, { status: 400, headers: NO_STORE })
      try {
        const items = await files.list(sessionId, request.signal)
        return Response.json({ sessionId, items }, { headers: NO_STORE })
      } catch (error) {
        if (request.signal.aborted) throw error
        if (isNotFound(error)) return Response.json({ error: 'No such session.' }, { status: 404, headers: NO_STORE })
        logger.warn('could not list files of %s: %s', sessionId, error instanceof Error ? error.message : String(error))
        return Response.json({ error: 'Could not read the session.' }, { status: 500, headers: NO_STORE })
      }
    },
  })

  ctx.connection.fetch.register({
    path: EVENTS_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: request => streams.respond(request, ({ send }) => notices.listen(sessions => send({ type: 'change', sessions }))),
  })
}
