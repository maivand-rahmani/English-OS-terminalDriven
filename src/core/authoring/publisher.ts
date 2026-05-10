import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { execFileSync } from 'node:child_process'
import { validatePack } from '../content/validate.js'
import { ContentPackManifestSchema } from '../content/schemas.js'

export interface PublishResult {
  success: boolean
  outputPath: string
  packId: string
  errors: string[]
}

/**
 * Publish a content pack by validating and packaging it into a distributable archive.
 *
 * Runs all validation (schema + quality gates), then creates a .tar.gz archive
 * of the pack directory. The archive includes: manifest.json, lessons/, resources/.
 *
 * @param packPath - Path to the validated pack directory
 * @param outputPath - Path for the output .tar.gz file
 * @returns PublishResult with success status, errors, and output path
 */
export function publishPack(packPath: string, outputPath: string): PublishResult {
  const errors: string[] = []

  // 1. Validate pack exists
  if (!existsSync(packPath)) {
    errors.push(`Pack path does not exist: ${packPath}`)
    return { success: false, outputPath, packId: '', errors }
  }

  // 2. Validate manifest
  const manifestPath = join(packPath, 'manifest.json')
  if (!existsSync(manifestPath)) {
    errors.push('manifest.json not found')
    return { success: false, outputPath, packId: '', errors }
  }

  let manifest: Record<string, unknown>
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as Record<string, unknown>
  } catch {
    errors.push('manifest.json is not valid JSON')
    return { success: false, outputPath, packId: '', errors }
  }

  const manifestResult = ContentPackManifestSchema.safeParse(manifest)
  if (!manifestResult.success) {
    for (const issue of manifestResult.error.issues) {
      errors.push(`Manifest ${issue.path.join('.')}: ${issue.message}`)
    }
    return { success: false, outputPath, packId: '', errors }
  }

  const packId = manifestResult.data.id

  // 3. Validate full pack structure
  const validation = validatePack(packPath)
  if (!validation.valid) {
    for (const err of validation.errors) {
      errors.push(`Validation error: ${err.file}: ${err.message}`)
    }
    return { success: false, outputPath, packId, errors }
  }

  // 4. Create tar.gz archive
  try {
    const parentDir = join(packPath, '..')
    const packName = relative(parentDir, packPath)

    // Use system tar for reliable .tar.gz creation
    execFileSync('tar', ['-czf', outputPath, '-C', parentDir, packName], {
      stdio: 'pipe',
      timeout: 30000,
    })
  } catch (e) {
    errors.push(`Archiving failed: ${e instanceof Error ? e.message : String(e)}`)
    return { success: false, outputPath, packId, errors }
  }

  return { success: true, outputPath, packId, errors }
}

/**
 * Read a published pack's manifest without extracting the archive.
 * Returns the manifest object or null on failure.
 */
export function readPublishedPackInfo(archivePath: string): { packId: string; version: string; name: string } | null {
  try {
    const output = execFileSync('tar', ['-xzf', archivePath, '--to-stdout'], {
      stdio: 'pipe',
      timeout: 10000,
    })
    // tar --to-stdout outputs all files; we need just manifest.json
    const manifestOutput = execFileSync('tar', ['-xzf', archivePath, '--to-stdout', '*/manifest.json'], {
      stdio: 'pipe',
      timeout: 10000,
    })
    const manifest = JSON.parse(manifestOutput.toString('utf-8'))
    return {
      packId: manifest.id ?? 'unknown',
      version: manifest.version ?? '0.0.0',
      name: manifest.name ?? 'Unknown',
    }
  } catch {
    return null
  }
}
