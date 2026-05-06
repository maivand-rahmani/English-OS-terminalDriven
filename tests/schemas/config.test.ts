import { describe, it, expect } from 'vitest'
import { ConfigSchema, AiConfigSchema } from '../../src/core/schemas/config.js'

describe('ConfigSchema', () => {
  it('accepts a fully specified config', () => {
    const config = ConfigSchema.parse({
      dailyGoalMinutes: 30,
      uiLanguage: 'en',
      ai: { enabled: false, baseUrl: 'http://localhost', model: 'gpt-4' },
      dataDir: '/tmp/english',
    })
    expect(config.dailyGoalMinutes).toBe(30)
    expect(config.uiLanguage).toBe('en')
    expect(config.ai.enabled).toBe(false)
    expect(config.ai.baseUrl).toBe('http://localhost')
    expect(config.ai.model).toBe('gpt-4')
    expect(config.dataDir).toBe('/tmp/english')
  })

  it('applies defaults for partial config', () => {
    const config = ConfigSchema.parse({ dailyGoalMinutes: 60 })
    expect(config.dailyGoalMinutes).toBe(60)
    expect(config.uiLanguage).toBe('en-ru-hints')
    expect(config.ai.enabled).toBe(true)
    expect(config.ai.baseUrl).toBe('https://opencode.ai/zen/go/v1')
    expect(config.ai.model).toBe('deepseek-v4-flash')
    expect(config.dataDir).toBe('~/.english-os')
  })

  it('applies all defaults for empty object', () => {
    const config = ConfigSchema.parse({})
    expect(config.dailyGoalMinutes).toBe(120)
    expect(config.uiLanguage).toBe('en-ru-hints')
    expect(config.dataDir).toBe('~/.english-os')
  })

  it('rejects dailyGoalMinutes below 10', () => {
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: 5 })).toThrow()
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: 0 })).toThrow()
  })

  it('rejects dailyGoalMinutes above 480', () => {
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: 481 })).toThrow()
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: 999 })).toThrow()
  })

  it('rejects non-integer dailyGoalMinutes', () => {
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: 30.5 })).toThrow()
  })

  it('rejects non-numeric dailyGoalMinutes', () => {
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: 'thirty' })).toThrow()
  })

  it('rejects negative dailyGoalMinutes', () => {
    expect(() => ConfigSchema.parse({ dailyGoalMinutes: -10 })).toThrow()
  })

  it('rejects invalid uiLanguage value', () => {
    expect(() => ConfigSchema.parse({ uiLanguage: 'fr' })).toThrow()
  })

  it('accepts valid uiLanguage values', () => {
    expect(ConfigSchema.parse({ uiLanguage: 'en' }).uiLanguage).toBe('en')
    expect(ConfigSchema.parse({ uiLanguage: 'ru' }).uiLanguage).toBe('ru')
    expect(ConfigSchema.parse({ uiLanguage: 'en-ru-hints' }).uiLanguage).toBe('en-ru-hints')
  })

  it('defaults uiLanguage to en-ru-hints', () => {
    expect(ConfigSchema.parse({}).uiLanguage).toBe('en-ru-hints')
  })

  it('rejects non-URL baseUrl', () => {
    expect(() => ConfigSchema.parse({ ai: { baseUrl: 'not-a-url' } })).toThrow()
  })

  it('rejects empty model', () => {
    expect(() => ConfigSchema.parse({ ai: { model: '' } })).toThrow()
  })
})

describe('AiConfigSchema', () => {
  it('accepts a fully specified AI config', () => {
    const config = AiConfigSchema.parse({
      enabled: false,
      baseUrl: 'https://example.com/api',
      model: 'custom-model',
    })
    expect(config.enabled).toBe(false)
    expect(config.baseUrl).toBe('https://example.com/api')
    expect(config.model).toBe('custom-model')
  })

  it('applies defaults for empty AI config', () => {
    const config = AiConfigSchema.parse({})
    expect(config.enabled).toBe(true)
    expect(config.baseUrl).toBe('https://opencode.ai/zen/go/v1')
    expect(config.model).toBe('deepseek-v4-flash')
  })

  it('rejects non-boolean enabled', () => {
    expect(() => AiConfigSchema.parse({ enabled: 'yes' })).toThrow()
  })
})
