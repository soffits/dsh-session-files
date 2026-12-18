import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collectFiles, isRelevantEvent, resolvePath } from '../src/collect.js'

const SHA_A = `sha256:${'a'.repeat(64)}`
const SHA_B = `sha256:${'b'.repeat(64)}`

const presented = (seq, files) => ({ type: 'deliverables/presented', seq, time: 1000 + seq, data: { turn: 1, callId: `call-${seq}`, files } })
const posted = (seq, content, source = { kind: 'telegram-post', form: 'notice', channel: 'telegram' }) => ({
  type: 'user/message', seq, time: 1000 + seq, data: { id: `m${seq}`, role: 'user', content, source },
})
const reply = (seq, text) => ({
  type: 'assistant/message', seq, time: 1000 + seq,
  data: { turn: 1, step: 1, message: { role: 'assistant', content: [{ type: 'reasoning', text: '![no](/tmp/not-this.png)' }, { type: 'text', text }] } },
})

test('presented files are listed newest first with their description', () => {
  const items = collectFiles([
    presented(1, [{ path: '/work/report.html', description: 'Weekly report\nsecond line' }]),
    presented(2, [{ path: 'notes/plan.md' }, { path: '' }, { description: 'no path' }]),
  ], { cwd: '/work' })
  assert.deepEqual(items.map(item => [item.name, item.path, item.note, item.source]), [
    ['plan.md', '/work/notes/plan.md', undefined, 'present'],
    ['report.html', '/work/report.html', 'Weekly report', 'present'],
  ])
})

test('a file sent again moves to the top and keeps the latest description', () => {
  const items = collectFiles([
    presented(1, [{ path: '/w/a.pdf', description: 'first' }]),
    presented(2, [{ path: '/w/b.pdf' }]),
    presented(3, [{ path: '/w/a.pdf', description: 'revised' }]),
  ])
  assert.deepEqual(items.map(item => [item.name, item.note, item.seq]), [['a.pdf', 'revised', 3], ['b.pdf', undefined, 2]])
})

test('attachments posted by a channel are listed, the person\'s own uploads are not', () => {
  const paths = { [SHA_A]: '/store/files/aa/dashboard.html', [SHA_B]: '/cache/b.png' }
  const items = collectFiles([
    posted(1, [{ type: 'text', text: 'Here is the board' }, { type: 'image', attachment: { attachmentId: SHA_B, mediaType: 'image/png', name: 'board.png' } }, { type: 'file', attachment: { attachmentId: SHA_A, name: 'dashboard.html', bytes: 10 } }]),
    posted(2, [{ type: 'file', attachment: { attachmentId: `sha256:${'c'.repeat(64)}`, name: 'mine.pdf' } }], { kind: 'user' }),
  ], { attachmentPath: block => paths[block.attachment.attachmentId] })
  assert.deepEqual(items.map(item => [item.name, item.path, item.note, item.channel]), [
    ['dashboard.html', '/store/files/aa/dashboard.html', 'Here is the board', 'telegram'],
    ['board.png', '/cache/b.png', 'Here is the board', 'telegram'],
  ])
})

test('an attachment without a name gets one from its id and media type', () => {
  const [item] = collectFiles([posted(1, [{ type: 'image', attachment: { attachmentId: SHA_B, mediaType: 'image/jpeg' } }])])
  assert.equal(item.name, 'bbbbbbbbbbbb.jpg')
  const [named] = collectFiles([posted(1, [{ type: 'image', attachment: { attachmentId: SHA_B, mediaType: 'image/webp', name: 'C:\\shots\\board' } }])])
  assert.equal(named.name, 'board.webp')
  assert.equal(item.path, undefined)
})

test('local images in reply text are listed, links and reasoning are not', () => {
  const items = collectFiles([
    reply(1, 'Here: ![Home screen](/shots/home%20dark.png) and [the log](/var/log/x.log) and ![web](https://example.com/a.png) and ![](<file:///shots/b c.jpg>)'),
  ])
  assert.deepEqual(items.map(item => [item.name, item.path, item.note]), [
    ['b c.jpg', '/shots/b c.jpg', undefined],
    ['home dark.png', '/shots/home dark.png', 'Home screen'],
  ])
})

test('relevant events are the ones that can change the list', () => {
  assert.equal(isRelevantEvent(presented(1, [])), true)
  assert.equal(isRelevantEvent(posted(1, [{ type: 'file', attachment: { attachmentId: SHA_A } }])), true)
  assert.equal(isRelevantEvent(posted(1, [{ type: 'text', text: 'hi' }])), false)
  assert.equal(isRelevantEvent(posted(1, [{ type: 'file', attachment: { attachmentId: SHA_A } }], { kind: 'user' })), false)
  assert.equal(isRelevantEvent(reply(1, 'see ![x](/a.png)')), true)
  assert.equal(isRelevantEvent(reply(1, 'plain words')), false)
  assert.equal(isRelevantEvent({ type: 'turn/start', data: {} }), false)
})

test('relative paths resolve against the session directory', () => {
  assert.equal(resolvePath('/work/', './a/b.md'), '/work/a/b.md')
  assert.equal(resolvePath(undefined, 'a.md'), 'a.md')
  assert.equal(resolvePath('/work', 'C:\\x\\y.md'), 'C:\\x\\y.md')
})
