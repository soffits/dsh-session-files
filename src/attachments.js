import { copyFileSync, existsSync, linkSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { imageExtension } from './collect.js'

const ATTACHMENT_ID = /^sha256:([0-9a-f]{64})$/

export function createAttachmentPaths({ attachments, cacheDir, toProcessPath, warn = () => {} }) {
  return (block) => {
    if (attachments === undefined) return undefined
    const match = ATTACHMENT_ID.exec(block.attachment?.attachmentId ?? '')
    if (match === null) return undefined
    try {
      const host = block.type === 'file'
        ? attachments.fileHostPath?.(block.attachment)
        : imagePath(attachments.imageHostPath?.(block.attachment), match[1], block.attachment.mediaType)
      return host === undefined ? undefined : toProcessPath(host)
    } catch (error) {
      warn(`attachment ${block.attachment.attachmentId}: ${error instanceof Error ? error.message : String(error)}`)
      return undefined
    }
  }

  function imagePath(stored, sha, mediaType) {
    if (stored === undefined) return undefined
    const target = join(cacheDir, `${sha}.${imageExtension(mediaType) ?? 'png'}`)
    if (existsSync(target)) return target
    if (!existsSync(stored)) return undefined
    mkdirSync(cacheDir, { recursive: true })
    const partial = `${target}.${process.pid}.${Date.now()}.part`
    try {
      try {
        linkSync(stored, partial)
      } catch {
        copyFileSync(stored, partial)
      }
      renameSync(partial, target)
    } finally {
      rmSync(partial, { force: true })
    }
    return target
  }
}
