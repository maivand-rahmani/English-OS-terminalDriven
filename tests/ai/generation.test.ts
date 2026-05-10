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

describe('generateMCQDistractors', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { generateMCQDistractors } = await import('../../src/core/ai/generation.js')
    const result = await generateMCQDistractors('What is the past tense of go?', 'went', 'past-tense', 'A2', 3)
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI response and returns MCQ distractors', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        question: 'What is the past tense of go?',
        correctAnswer: 'went',
        distractors: ['gone', 'goed', 'was going'],
        conceptId: 'past-tense-irregular',
        difficulty: 3,
      }),
    })

    const { generateMCQDistractors } = await import('../../src/core/ai/generation.js')
    const result = await generateMCQDistractors('What is the past tense of go?', 'went', 'past-tense-irregular', 'A2', 3)

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.question).toBe('What is the past tense of go?')
    expect(result.data!.correctAnswer).toBe('went')
    expect(result.data!.distractors).toHaveLength(3)
    expect(result.data!.distractors).toContain('gone')
    expect(result.data!.conceptId).toBe('past-tense-irregular')
    expect(result.data!.difficulty).toBe(3)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: 'Not valid JSON at all',
    })

    const { generateMCQDistractors } = await import('../../src/core/ai/generation.js')
    const result = await generateMCQDistractors('What is the past tense of go?', 'went', 'past-tense', 'A2', 3)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure when AI returns incomplete data', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ question: 'incomplete' }),
    })

    const { generateMCQDistractors } = await import('../../src/core/ai/generation.js')
    const result = await generateMCQDistractors('What is the past tense of go?', 'went', 'past-tense', 'A2', 3)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Rate limit exceeded'))

    const { generateMCQDistractors } = await import('../../src/core/ai/generation.js')
    const result = await generateMCQDistractors('What is the past tense of go?', 'went', 'past-tense', 'A2', 3)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Rate limit exceeded')
  })
})

describe('generateExamples', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { generateExamples } = await import('../../src/core/ai/generation.js')
    const result = await generateExamples('present-perfect', 'Present Perfect', 'B1', 2)
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI response and returns generated examples', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        conceptId: 'present-perfect',
        examples: [
          {
            sentence: 'I have visited Paris three times.',
            translation: '(Я посетил Париж три раза.)',
            explanation: 'Present perfect is used for life experiences.',
            difficulty: 3,
          },
          {
            sentence: 'She has already finished her homework.',
            explanation: 'Present perfect with "already" for completed actions.',
            difficulty: 2,
          },
        ],
      }),
    })

    const { generateExamples } = await import('../../src/core/ai/generation.js')
    const result = await generateExamples('present-perfect', 'Present Perfect', 'B1', 2)

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.conceptId).toBe('present-perfect')
    expect(result.data!.examples).toHaveLength(2)
    expect(result.data!.examples[0].sentence).toContain('visited Paris')
    expect(result.data!.examples[0].translation).toBeDefined()
    expect(result.data!.examples[1].explanation).toContain('already')
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: '{ broken json',
    })

    const { generateExamples } = await import('../../src/core/ai/generation.js')
    const result = await generateExamples('present-perfect', 'Present Perfect', 'B1', 2)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure when AI returns incomplete data', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ conceptId: 'present-perfect' }),
    })

    const { generateExamples } = await import('../../src/core/ai/generation.js')
    const result = await generateExamples('present-perfect', 'Present Perfect', 'B1', 2)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Model unavailable'))

    const { generateExamples } = await import('../../src/core/ai/generation.js')
    const result = await generateExamples('present-perfect', 'Present Perfect', 'B1', 2)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Model unavailable')
  })
})

describe('generateParaphrases', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { generateParaphrases } = await import('../../src/core/ai/generation.js')
    const result = await generateParaphrases('I like to read books.', 'B1', 3)
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI response and returns paraphrases', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        original: 'I like to read books.',
        paraphrases: [
          {
            text: 'I enjoy reading books.',
            styleNotes: 'More formal, using gerund.',
            difficulty: 2,
          },
          {
            text: "I'm really into reading.",
            styleNotes: 'Informal, conversational.',
            difficulty: 3,
          },
        ],
      }),
    })

    const { generateParaphrases } = await import('../../src/core/ai/generation.js')
    const result = await generateParaphrases('I like to read books.', 'B1', 3)

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.original).toBe('I like to read books.')
    expect(result.data!.paraphrases).toHaveLength(2)
    expect(result.data!.paraphrases[0].text).toContain('enjoy reading')
    expect(result.data!.paraphrases[0].styleNotes).toBeDefined()
    expect(result.data!.paraphrases[1].difficulty).toBe(3)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: 'Not JSON',
    })

    const { generateParaphrases } = await import('../../src/core/ai/generation.js')
    const result = await generateParaphrases('I like to read books.', 'B1', 3)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure when AI returns incomplete data', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ original: 'I like to read books.' }),
    })

    const { generateParaphrases } = await import('../../src/core/ai/generation.js')
    const result = await generateParaphrases('I like to read books.', 'B1', 3)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Timeout'))

    const { generateParaphrases } = await import('../../src/core/ai/generation.js')
    const result = await generateParaphrases('I like to read books.', 'B1', 3)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Timeout')
  })
})

describe('generatePracticeVariants', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { generatePracticeVariants } = await import('../../src/core/ai/generation.js')
    const result = await generatePracticeVariants('fill-blank', 'She ___ (go) to school.', 'present-simple', 'A2', 2)
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI response and returns practice variants', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        originalExerciseId: 'present-simple-variant',
        type: 'fill-blank',
        variants: [
          {
            prompt: 'He ___ (play) tennis every Sunday.',
            answers: ['plays'],
            difficulty: 2,
            hints: ['Third person singular takes -s'],
          },
          {
            prompt: 'They ___ (watch) TV in the evening.',
            answers: ['watch'],
            difficulty: 1,
            hints: ['Plural subjects use base form'],
          },
        ],
      }),
    })

    const { generatePracticeVariants } = await import('../../src/core/ai/generation.js')
    const result = await generatePracticeVariants('fill-blank', 'She ___ (go) to school.', 'present-simple', 'A2', 2)

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.originalExerciseId).toBe('present-simple-variant')
    expect(result.data!.type).toBe('fill-blank')
    expect(result.data!.variants).toHaveLength(2)
    expect(result.data!.variants[0].answers).toEqual(['plays'])
    expect(result.data!.variants[0].hints).toHaveLength(1)
    expect(result.data!.variants[1].answers).toEqual(['watch'])
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: '{{{ invalid',
    })

    const { generatePracticeVariants } = await import('../../src/core/ai/generation.js')
    const result = await generatePracticeVariants('fill-blank', 'She ___ (go) to school.', 'present-simple', 'A2', 2)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure when AI returns incomplete data', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ originalExerciseId: 'test' }),
    })

    const { generatePracticeVariants } = await import('../../src/core/ai/generation.js')
    const result = await generatePracticeVariants('fill-blank', 'She ___ (go) to school.', 'present-simple', 'A2', 2)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Server error'))

    const { generatePracticeVariants } = await import('../../src/core/ai/generation.js')
    const result = await generatePracticeVariants('fill-blank', 'She ___ (go) to school.', 'present-simple', 'A2', 2)

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Server error')
  })
})

describe('generateReviewExercise', () => {
  it('returns error when no API key configured', async () => {
    delete process.env.ENGLISH_OS_API_KEY
    const { generateReviewExercise } = await import('../../src/core/ai/generation.js')
    const result = await generateReviewExercise(['past-tense', 'irregular-verbs'], 'past tense errors with irregular verbs', 'B1')
    expect(result.success).toBe(false)
    expect(result.error).toContain('not configured')
  })

  it('parses valid AI response and returns review exercise', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({
        conceptIds: ['past-tense', 'irregular-verbs'],
        exercise: {
          type: 'fill-blank',
          prompt: 'Complete: Yesterday, she ___ (go) to the market.',
          answers: ['went'],
          explanation: 'Past simple is used for completed past actions.',
        },
        sourceMistakes: ['past-tense-errors', 'irregular-verb-conjugation'],
      }),
    })

    const { generateReviewExercise } = await import('../../src/core/ai/generation.js')
    const result = await generateReviewExercise(['past-tense', 'irregular-verbs'], 'past tense errors with irregular verbs', 'B1')

    expect(result.success).toBe(true)
    expect(result.data).toBeDefined()
    expect(result.data!.conceptIds).toHaveLength(2)
    expect(result.data!.conceptIds).toContain('past-tense')
    expect(result.data!.exercise.type).toBe('fill-blank')
    expect(result.data!.exercise.answers).toContain('went')
    expect(result.data!.exercise.answers).toEqual(['went'])
    expect(result.data!.exercise.explanation).toContain('Past simple')
    expect(result.data!.sourceMistakes).toHaveLength(2)
  })

  it('handles invalid JSON from AI model', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: 'no json here',
    })

    const { generateReviewExercise } = await import('../../src/core/ai/generation.js')
    const result = await generateReviewExercise(['past-tense'], 'past tense errors', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI returned invalid JSON. Please try again.')
  })

  it('handles schema validation failure when AI returns incomplete data', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockResolvedValueOnce({
      text: JSON.stringify({ conceptIds: ['past-tense'] }),
    })

    const { generateReviewExercise } = await import('../../src/core/ai/generation.js')
    const result = await generateReviewExercise(['past-tense'], 'past tense errors', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI response failed validation.')
  })

  it('handles AI model throwing an error', async () => {
    process.env.ENGLISH_OS_API_KEY = 'test-key'
    const ai = await import('ai')
    ;(ai.generateText as Mock).mockRejectedValueOnce(new Error('Internal server error'))

    const { generateReviewExercise } = await import('../../src/core/ai/generation.js')
    const result = await generateReviewExercise(['past-tense'], 'past tense errors', 'B1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('AI request failed: Internal server error')
  })
})
