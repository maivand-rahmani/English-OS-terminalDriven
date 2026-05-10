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

describe('getRewriteEvaluation', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getRewriteEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getRewriteEvaluation('Original text', 'Rewritten text', 'B1')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI rewrite evaluation response', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        original: 'The quick brown fox jumps over the lazy dog.',
        rewrite: 'A speedy brown fox leaps over the sleepy hound.',
        isEquivalent: true,
        confidence: 0.95,
        differences: ["'quick' changed to 'speedy'", "'jumps' changed to 'leaps'"],
        equivalenceScore: 0.9,
      }),
    })

    const { getRewriteEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getRewriteEvaluation('The quick brown fox jumps over the lazy dog.', 'A speedy brown fox leaps over the sleepy hound.', 'B1')

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.isEquivalent).toBe(true)
    expect(result.data!.confidence).toBe(0.95)
    expect(result.data!.differences).toHaveLength(2)
    expect(result.data!.equivalenceScore).toBe(0.9)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: 'Not JSON at all',
    })

    const { getRewriteEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getRewriteEvaluation('Original', 'Rewrite', 'A2')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ foo: 'bar' }),
    })

    const { getRewriteEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getRewriteEvaluation('Original', 'Rewrite', 'B2')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('API rate limit exceeded'))

    const { getRewriteEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getRewriteEvaluation('Original', 'Rewrite', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: API rate limit exceeded')
  })
})

describe('getTranslationEvaluation', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getTranslationEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getTranslationEvaluation('Hello', 'Bonjour', 'en', 'fr', 'A2')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI translation evaluation response', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        sourceText: 'Hello, how are you?',
        translation: 'Bonjour, comment allez-vous ?',
        isEquivalent: true,
        confidence: 0.98,
        meaningPreserved: true,
        grammarIssues: [],
        accuracyScore: 0.95,
      }),
    })

    const { getTranslationEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getTranslationEvaluation('Hello, how are you?', 'Bonjour, comment allez-vous ?', 'en', 'fr', 'A2')

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.isEquivalent).toBe(true)
    expect(result.data!.meaningPreserved).toBe(true)
    expect(result.data!.grammarIssues).toHaveLength(0)
    expect(result.data!.accuracyScore).toBe(0.95)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: '{ broken json',
    })

    const { getTranslationEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getTranslationEvaluation('Hello', 'Hola', 'en', 'es', 'A2')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ invalidKey: 'no matching fields' }),
    })

    const { getTranslationEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getTranslationEvaluation('Hello', 'Hola', 'en', 'es', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Server timeout'))

    const { getTranslationEvaluation } = await import('../../src/core/ai/validation.js')
    const result = await getTranslationEvaluation('Hello', 'Hola', 'en', 'es', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Server timeout')
  })
})

describe('getGrammarScore', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getGrammarScore } = await import('../../src/core/ai/validation.js')
    const result = await getGrammarScore('He go to school.', 'A2')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI grammar score response', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        originalSentence: 'He go to school yesterday.',
        score: 65,
        errors: [
          { location: 'He go', type: 'subject-verb agreement', explanation: 'Third person singular needs goes', correction: 'He goes' },
          { location: 'yesterday', type: 'tense', explanation: 'Past tense needed for yesterday', correction: 'went' },
        ],
        overallFeedback: 'Your sentence has subject-verb agreement and tense issues.',
        grammarScore: 60,
      }),
    })

    const { getGrammarScore } = await import('../../src/core/ai/validation.js')
    const result = await getGrammarScore('He go to school yesterday.', 'A2')

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.score).toBe(65)
    expect(result.data!.errors).toHaveLength(2)
    expect(result.data!.errors[0].type).toBe('subject-verb agreement')
    expect(result.data!.errors[1].type).toBe('tense')
    expect(result.data!.grammarScore).toBe(60)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: 'plain text response',
    })

    const { getGrammarScore } = await import('../../src/core/ai/validation.js')
    const result = await getGrammarScore('Test sentence.', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ unrelated: 'data', nested: { value: 42 } }),
    })

    const { getGrammarScore } = await import('../../src/core/ai/validation.js')
    const result = await getGrammarScore('Test sentence.', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Model unavailable'))

    const { getGrammarScore } = await import('../../src/core/ai/validation.js')
    const result = await getGrammarScore('Test sentence.', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Model unavailable')
  })
})

describe('getSemanticSimilarity', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { getSemanticSimilarity } = await import('../../src/core/ai/validation.js')
    const result = await getSemanticSimilarity('Text A', 'Text B')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI semantic similarity response', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        textA: 'The meeting starts at 3 PM.',
        textB: 'The meeting will begin at 3 PM.',
        similarityScore: 0.95,
        confidence: 0.98,
        keyDifferences: ["'starts' vs 'will begin' - different tense but same meaning"],
      }),
    })

    const { getSemanticSimilarity } = await import('../../src/core/ai/validation.js')
    const result = await getSemanticSimilarity('The meeting starts at 3 PM.', 'The meeting will begin at 3 PM.')

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.similarityScore).toBe(0.95)
    expect(result.data!.confidence).toBe(0.98)
    expect(result.data!.keyDifferences).toHaveLength(1)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: '[no json',
    })

    const { getSemanticSimilarity } = await import('../../src/core/ai/validation.js')
    const result = await getSemanticSimilarity('Text A', 'Text B')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ wrong: 'shape', entirely: true }),
    })

    const { getSemanticSimilarity } = await import('../../src/core/ai/validation.js')
    const result = await getSemanticSimilarity('Text A', 'Text B')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Network error'))

    const { getSemanticSimilarity } = await import('../../src/core/ai/validation.js')
    const result = await getSemanticSimilarity('Text A', 'Text B')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Network error')
  })
})
