import { describe, it, expect } from 'vitest'
import { CefrLevelSchema, SkillTrackSchema, IsoDatetimeSchema, IdSchema } from '../../src/core/schemas/common.js'

describe('CefrLevelSchema', () => {
  it('accepts valid CEFR levels', () => {
    expect(CefrLevelSchema.parse('A2')).toBe('A2')
    expect(CefrLevelSchema.parse('B1')).toBe('B1')
    expect(CefrLevelSchema.parse('B2')).toBe('B2')
    expect(CefrLevelSchema.parse('C1')).toBe('C1')
    expect(CefrLevelSchema.parse('C2')).toBe('C2')
  })

  it('rejects levels outside the enum', () => {
    expect(() => CefrLevelSchema.parse('A1')).toThrow()
    expect(() => CefrLevelSchema.parse('D1')).toThrow()
    expect(() => CefrLevelSchema.parse('')).toThrow()
  })

  it('rejects non-string input', () => {
    expect(() => CefrLevelSchema.parse(null)).toThrow()
    expect(() => CefrLevelSchema.parse(123)).toThrow()
    expect(() => CefrLevelSchema.parse(undefined)).toThrow()
  })
})

describe('SkillTrackSchema', () => {
  it('accepts valid skill tracks', () => {
    expect(SkillTrackSchema.parse('grammar')).toBe('grammar')
    expect(SkillTrackSchema.parse('vocabulary')).toBe('vocabulary')
    expect(SkillTrackSchema.parse('listening')).toBe('listening')
    expect(SkillTrackSchema.parse('speaking')).toBe('speaking')
    expect(SkillTrackSchema.parse('writing')).toBe('writing')
  })

  it('rejects unknown tracks', () => {
    expect(() => SkillTrackSchema.parse('reading')).toThrow()
    expect(() => SkillTrackSchema.parse('')).toThrow()
    expect(() => SkillTrackSchema.parse('Grammar')).toThrow()
  })

  it('rejects non-string input', () => {
    expect(() => SkillTrackSchema.parse(null)).toThrow()
    expect(() => SkillTrackSchema.parse(0)).toThrow()
  })
})

describe('IsoDatetimeSchema', () => {
  it('accepts valid ISO datetime strings', () => {
    expect(IsoDatetimeSchema.parse('2024-01-15T10:30:00.000Z')).toBe('2024-01-15T10:30:00.000Z')
    expect(IsoDatetimeSchema.parse('2023-12-01T00:00:00.000Z')).toBe('2023-12-01T00:00:00.000Z')
  })

  it('rejects non-datetime strings', () => {
    expect(() => IsoDatetimeSchema.parse('not-a-date')).toThrow()
    expect(() => IsoDatetimeSchema.parse('')).toThrow()
  })

  it('rejects non-string input', () => {
    expect(() => IsoDatetimeSchema.parse(null)).toThrow()
    expect(() => IsoDatetimeSchema.parse(undefined)).toThrow()
  })
})

describe('IdSchema', () => {
  it('accepts non-empty strings', () => {
    expect(IdSchema.parse('abc123')).toBe('abc123')
    expect(IdSchema.parse('a')).toBe('a')
  })

  it('rejects empty string', () => {
    expect(() => IdSchema.parse('')).toThrow()
  })

  it('rejects non-string input', () => {
    expect(() => IdSchema.parse(null)).toThrow()
    expect(() => IdSchema.parse(undefined)).toThrow()
  })
})
