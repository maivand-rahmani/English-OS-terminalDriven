import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { getModelConfig, isAiConfigured } from '../../src/core/ai/provider.js'

const OLD_ENV = { ...process.env }

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  process.env = { ...OLD_ENV }
})

describe('getModelConfig', () => {
  it('returns configured=false when no API key', () => {
    delete process.env.ENGLISH_OS_API_KEY
    const config = getModelConfig()
    expect(config.configured).toBe(false)
  })

  it('returns configured=true when API key is set', () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const config = getModelConfig()
    expect(config.configured).toBe(true)
  })

  it('returns default values when env vars are not set', () => {
    delete process.env.ENGLISH_OS_AI_BASE_URL
    delete process.env.ENGLISH_OS_AI_MODEL
    const config = getModelConfig()
    expect(config.baseUrl).toBe('https://opencode.ai/zen/go/v1')
    expect(config.model).toBe('deepseek-v4-flash')
  })

  it('returns custom values from env vars', () => {
    process.env.ENGLISH_OS_AI_BASE_URL = 'https://custom.example.com/v1'
    process.env.ENGLISH_OS_AI_MODEL = 'custom-model'
    const config = getModelConfig()
    expect(config.baseUrl).toBe('https://custom.example.com/v1')
    expect(config.model).toBe('custom-model')
  })
})

describe('isAiConfigured', () => {
  it('returns false when API key is not set', () => {
    delete process.env.ENGLISH_OS_API_KEY
    expect(isAiConfigured()).toBe(false)
  })

  it('returns true when API key is set', () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    expect(isAiConfigured()).toBe(true)
  })

  it('returns true when API key is empty string', () => {
    process.env.ENGLISH_OS_API_KEY = ''
    expect(isAiConfigured()).toBe(false)
  })
})

describe('createEnglishModel', () => {
  it('returns null when no API key', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { createEnglishModel } = await import('../../src/core/ai/provider.js')
    const model = createEnglishModel()
    expect(model).toBeNull()
  })
})
