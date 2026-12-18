import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildClient } from '@soffits/dsh-plugin-sdk/host/build'

await buildClient({ root: resolve(dirname(fileURLToPath(import.meta.url)), '..') })
