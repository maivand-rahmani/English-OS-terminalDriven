import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { Mock } from 'vitest'

vi.mock('ai', () => ({
  generateText: vi.fn(),
}))

const OLD_ENV = { ...process.env }

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  process.env = { ...OLD_ENV }
})

describe('getSpeakingFeedback', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getSpeakingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getSpeakingFeedback('Hello world', 'A2', 'Introduce yourself')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI feedback response and extracts mistakes', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        fluency: 72,
        grammar: 65,
        vocabulary: 70,
        clarity: 68,
        strongPoint: 'Good structure in your explanation.',
        corrections: [
          { original: 'I have worked on it last month', corrected: 'I worked on it last month', explanation: 'Use Past Simple with exact past time.' },
          { original: 'We was happy', corrected: 'We were happy', explanation: 'Use "were" with plural subjects.' },
        ],
        mistakePatterns: ['past-tense', 'subject-verb-agreement'],
        nextDrill: 'Say 5 sentences about yesterday using Past Simple.',
      }),
    })

    const { getSpeakingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getSpeakingFeedback('I have worked on it last month. We was happy.', 'B1', 'Describe a past project')

    expect(result.success).toBe(true)
    expect(result.feedback).toBeDefined()
    expect(result.feedback!.fluency).toBe(72)
    expect(result.feedback!.grammar).toBe(65)
    expect(result.feedback!.vocabulary).toBe(70)
    expect(result.feedback!.clarity).toBe(68)
    expect(result.feedback!.strongPoint).toBe('Good structure in your explanation.')
    expect(result.feedback!.corrections).toHaveLength(2)
    expect(result.feedback!.nextDrill).toContain('Past Simple')
    expect(result.mistakes).toHaveLength(2)
    expect(result.mistakes![0].correction).toBe('I worked on it last month')
    expect(result.mistakes![0].track).toBe('speaking')
    expect(result.mistakes![0].severity).toBe('medium')
    expect(result.mistakes![1].correction).toBe('We were happy')
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: 'This is not JSON at all',
    })

    const { getSpeakingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getSpeakingFeedback('Hello', 'A2', 'Test')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Network error'))

    const { getSpeakingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getSpeakingFeedback('Hello', 'A2', 'Test')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Network error')
  })
})

describe('getWritingFeedback', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getWritingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getWritingFeedback('Hello world', 'A2', 'Write about your day')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI writing feedback and extracts mistakes', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        correctedVersion: 'Yesterday I worked on a project and built a new feature.',
        mainIssues: ['Past tense missing in finished actions', 'Article missing before singular countable noun'],
        vocabularyUpgrades: ['make project -> build a project', 'get better -> improve'],
        cefrEstimate: 'B1',
        nextTask: 'Write about your daily routine using Present Simple.',
      }),
    })

    const { getWritingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getWritingFeedback('Yesterday I work on project and build new feature.', 'B1', 'Write about your day')

    expect(result.success).toBe(true)
    expect(result.feedback).toBeDefined()
    expect(result.feedback!.correctedVersion).toContain('worked')
    expect(result.feedback!.mainIssues).toHaveLength(2)
    expect(result.feedback!.vocabularyUpgrades).toHaveLength(2)
    expect(result.feedback!.cefrEstimate).toBe('B1')
    expect(result.feedback!.nextTask).toContain('Present Simple')
    expect(result.mistakes).toHaveLength(2)
    expect(result.mistakes![0].track).toBe('writing')
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: '{ broken json',
    })

    const { getWritingFeedback } = await import('../../src/core/ai/feedback.js')
    const result = await getWritingFeedback('Hello', 'A2', 'Test')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })
})

describe('getGrammarExplanation', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getGrammarExplanation } = await import('../../src/core/ai/feedback.js')
    const result = await getGrammarExplanation('Present Simple', 'A2')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })
})
