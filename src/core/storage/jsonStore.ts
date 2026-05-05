import { readFile, writeFile, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import type { ZodSchema } from 'zod'

/**
 * Read a JSON file, validate with Zod.
 * On corruption: backs up the file as .bak-YYYY-MM-DD, creates a fresh file with defaults.
 * On missing file: creates a fresh file with defaults.
 */
export async function readJSON<T>(filePath: string, schema: ZodSchema<T>, defaults: T): Promise<T> {
  if (!existsSync(filePath)) {
    await writeJSON(filePath, defaults, schema)
    return defaults
  }

  try {
    const raw = await readFile(filePath, 'utf-8')
    const parsed = JSON.parse(raw)
    const validated = schema.parse(parsed)
    return validated
  } catch {
    // Backup corrupted file
    const dateStr = new Date().toISOString().split('T')[0]
    const backupPath = `${filePath}.bak-${dateStr}`
    try {
      await rename(filePath, backupPath)
    } catch {
      // If rename fails (e.g. file already removed), just continue
    }
    // Write fresh defaults
    await writeJSON(filePath, defaults, schema)
    return defaults
  }
}

/**
 * Write data as JSON with atomic write (write to .tmp, then rename).
 * Validates data against schema before writing.
 */
export async function writeJSON<T>(filePath: string, data: T, schema: ZodSchema<T>): Promise<void> {
  // Validate before writing
  schema.parse(data)

  const tmpPath = `${filePath}.tmp`
  const json = JSON.stringify(data, null, 2)
  await writeFile(tmpPath, json, 'utf-8')
  await rename(tmpPath, filePath)
}

/**
 * Ensure a file exists with default data. Does NOT overwrite existing files.
 */
export async function ensureFile<T>(filePath: string, defaults: T, schema: ZodSchema<T>): Promise<void> {
  if (!existsSync(filePath)) {
    await writeJSON(filePath, defaults, schema)
  }
}
