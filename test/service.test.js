import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAttachmentPaths } from '../src/attachments.js'
import { createSessionFiles } from '../src/service.js'

const presented = (seq, path) => ({ type: 'deliverables/presented', seq, time: seq, data: { turn: 1, callId: `c${seq}`, files: [{ path }] } })

function fakeQuery(logs) {
  let reads = 0
  return {
    get reads() { return reads },
    async readSession(id) {
      reads += 1
      if (!(id in logs)) throw Object.assign(new Error('missing'), { code: 'SESSION_QUERY_SESSION_NOT_FOUND' })
      return { session: { id, cwd: '/w' }, events: logs[id] }
    },
  }
}

test('lists are cached until the session changes', async () => {
  const logs = { s1: [presented(1, '/w/a.md')] }
  const query = fakeQuery(logs)
  const files = createSessionFiles({ sessionQuery: query, attachmentPath: () => undefined })
  assert.deepEqual((await files.list('s1')).map(item => item.name), ['a.md'])
  await files.list('s1')
  assert.equal(query.reads, 1)
  logs.s1 = [...logs.s1, presented(2, '/w/b.md')]
  files.invalidate('s1')
  assert.deepEqual((await files.list('s1')).map(item => item.name), ['b.md', 'a.md'])
  assert.equal(query.reads, 2)
})

test('a failed read is not cached and keeps its code', async () => {
  const query = fakeQuery({})
  const files = createSessionFiles({ sessionQuery: query, attachmentPath: () => undefined })
  await assert.rejects(files.list('nope'), { code: 'SESSION_QUERY_SESSION_NOT_FOUND' })
  await assert.rejects(files.list('nope'))
  assert.equal(query.reads, 2)
})

for (const [dsh, scope, pathOf] of [
  ['0.3', { workspaceRoot: '/w' }, file => file],
  ['0.4', { roots: [{ host: { kind: 'local' }, rootDir: '/w' }] }, file => file.path],
]) test(`files gone from disk are marked, checked through the session filesystem on every list (DSH ${dsh})`, async () => {
  const present = new Set(['/w/a.md'])
  const workspaceFiles = {
    async scopeOf(id) { return { sessionId: id, ...scope } },
    async stat(_scope, file) {
      const path = pathOf(file)
      if (!present.has(path)) throw Object.assign(new Error('gone'), { code: 'workspace-file/not-found' })
      return { absolutePath: path }
    },
  }
  const files = createSessionFiles({ sessionQuery: fakeQuery({ s: [presented(1, '/w/a.md'), presented(2, '/w/b.md')] }), workspaceFiles, attachmentPath: () => undefined })
  assert.deepEqual((await files.list('s')).map(item => [item.name, item.missing === true]), [['b.md', true], ['a.md', false]])
  present.add('/w/b.md')
  assert.deepEqual((await files.list('s')).map(item => item.missing === true), [false, false])
})

test('stored images get a link with their name and type so the preview can show them', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsf-'))
  try {
    const stored = join(root, 'object')
    writeFileSync(stored, 'png bytes')
    const sha = 'd'.repeat(64)
    const pathOf = createAttachmentPaths({
      attachments: { imageHostPath: () => stored, fileHostPath: ref => `/files/${ref.name}` },
      cacheDir: join(root, 'cache'),
      toProcessPath: host => host,
    })
    const image = pathOf({ type: 'image', attachment: { attachmentId: `sha256:${sha}`, mediaType: 'image/png', name: 'board' } })
    assert.equal(image, join(root, 'cache', sha, 'board.png'))
    assert.equal(readFileSync(image, 'utf8'), 'png bytes')
    assert.equal(statSync(image).ino, statSync(stored).ino)
    assert.equal(pathOf({ type: 'image', attachment: { attachmentId: `sha256:${sha}`, mediaType: 'image/png', name: 'board' } }), image)
    assert.equal(pathOf({ type: 'image', attachment: { attachmentId: `sha256:${sha}`, mediaType: 'image/png', name: '..' } }), join(root, 'cache', sha, 'dddddddddddd.png'))
    assert.equal(pathOf({ type: 'file', attachment: { attachmentId: `sha256:${sha}`, name: 'x.pdf' } }), '/files/x.pdf')
    assert.equal(pathOf({ type: 'image', attachment: { attachmentId: '../../etc/passwd' } }), undefined)
    assert.equal(createAttachmentPaths({ attachments: undefined, cacheDir: root, toProcessPath: h => h })({ type: 'file', attachment: { attachmentId: `sha256:${sha}` } }), undefined)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
