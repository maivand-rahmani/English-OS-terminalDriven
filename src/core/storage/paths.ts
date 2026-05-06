import { homedir } from 'node:os'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Resolve the data directory path.
 * Default is ~/.english-os. Custom path overrides.
 * Creates the directory if it doesn't exist.
 */
export function getDataDir(customPath?: string): string {
  const raw = customPath ?? '~/.english-os'
  const resolved = raw.startsWith('~') ? resolve(homedir(), raw.slice(2)) : resolve(raw)
  mkdirSync(resolved, { recursive: true })
  return resolved
}

/**
 * Resolve the content packs directory inside the data directory.
 * Creates the directory if it doesn't exist.
 */
export function getContentDir(dataDir: string): string {
  const contentDir = resolve(dataDir, 'content')
  mkdirSync(contentDir, { recursive: true })
  return contentDir
}
