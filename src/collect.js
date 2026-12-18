const IMAGE = /!\[([^\]\n]*)\]\(\s*<?((?:file:\/\/)?(?:\/|[A-Za-z]:[\\/])[^)>\n]*?)>?(?:\s+"[^"\n]*")?\s*\)/g
const NOTE_LENGTH = 160

export function isRelevantEvent(event) {
  if (event?.type === 'deliverables/presented') return true
  const data = event?.data
  if (event?.type === 'user/message') return isPosted(data) && attachmentBlocks(data).length > 0
  if (event?.type === 'assistant/message') return replyText(data).includes('![')
  return false
}

export function collectFiles(events, { cwd, attachmentPath } = {}) {
  const found = new Map()
  const add = (item) => {
    found.delete(item.key)
    found.set(item.key, item)
  }
  for (const event of events) {
    if (event?.type === 'deliverables/presented') {
      const files = Array.isArray(event.data?.files) ? event.data.files : []
      for (const file of files) {
        if (typeof file?.path !== 'string' || file.path.trim() === '') continue
        const path = resolvePath(cwd, file.path)
        add({
          key: `path:${path}`,
          source: 'present',
          name: basename(path),
          path,
          note: noteOf(file.description),
          time: event.time,
          seq: event.seq,
        })
      }
    } else if (event?.type === 'user/message' && isPosted(event.data)) {
      const note = noteOf(messageText(event.data))
      const channel = typeof event.data.source.channel === 'string' ? event.data.source.channel : undefined
      for (const block of attachmentBlocks(event.data)) {
        const attachment = block.attachment
        const path = attachmentPath?.(block)
        add({
          key: `attachment:${attachment.attachmentId}`,
          source: 'post',
          ...(channel === undefined ? {} : { channel }),
          name: attachmentName(block),
          ...(path === undefined ? {} : { path }),
          note,
          time: event.time,
          seq: event.seq,
        })
      }
    } else if (event?.type === 'assistant/message') {
      for (const image of replyImages(replyText(event.data))) {
        const path = resolvePath(cwd, image.path)
        add({
          key: `path:${path}`,
          source: 'reply',
          name: basename(path),
          path,
          note: noteOf(image.alt),
          time: event.time,
          seq: event.seq,
        })
      }
    }
  }
  return [...found.values()].reverse()
}

function isPosted(data) {
  const kind = data?.source?.kind
  return data?.role === 'user' && typeof kind === 'string' && kind !== 'user'
}

function attachmentBlocks(data) {
  const content = Array.isArray(data?.content) ? data.content : []
  return content.filter(block => (block?.type === 'image' || block?.type === 'file')
    && typeof block.attachment?.attachmentId === 'string')
}

export function attachmentName(block) {
  const extension = block.type === 'image' ? imageExtension(block.attachment.mediaType) : undefined
  const given = typeof block.attachment.name === 'string' ? basename(block.attachment.name.trim()) : ''
  const name = given.replace(/^\.+$/, '') || block.attachment.attachmentId.replace(/^sha256:/, '').slice(0, 12)
  return extension === undefined || /\.[A-Za-z0-9]+$/.test(name) ? name : `${name}.${extension}`
}

export function imageExtension(mediaType) {
  const match = /^image\/([a-z0-9.+-]+)$/i.exec(mediaType ?? '')
  if (match === null) return undefined
  const subtype = match[1].toLowerCase()
  if (subtype === 'jpeg') return 'jpg'
  if (subtype === 'svg+xml') return 'svg'
  return subtype.replace(/[^a-z0-9]/g, '')
}

function messageText(data) {
  const content = Array.isArray(data?.content) ? data.content : []
  return content.filter(block => block?.type === 'text' && typeof block.text === 'string').map(block => block.text).join('\n')
}

function replyText(data) {
  return messageText(data?.message)
}

function replyImages(text) {
  const images = []
  for (const match of text.matchAll(IMAGE)) {
    let path = match[2].trim()
    if (path.startsWith('file://')) path = path.slice('file://'.length)
    try {
      path = decodeURI(path)
    } catch {
    }
    images.push({ alt: match[1], path })
  }
  return images
}

function noteOf(text) {
  if (typeof text !== 'string') return undefined
  const line = text.split('\n').map(part => part.trim()).find(part => part !== '')
  if (line === undefined) return undefined
  const chars = [...line]
  return chars.length > NOTE_LENGTH ? `${chars.slice(0, NOTE_LENGTH - 1).join('')}…` : line
}

export function resolvePath(cwd, path) {
  if (/^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(path)) return path
  if (typeof cwd !== 'string' || cwd === '') return path
  return `${cwd.replace(/[/\\]+$/, '')}/${path.replace(/^(?:\.?[/\\])+/, '')}`
}

export function basename(path) {
  const at = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  return at === -1 ? path : path.slice(at + 1)
}
