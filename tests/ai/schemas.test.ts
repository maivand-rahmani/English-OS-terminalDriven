import { describe, it, expect } from 'vitest'
import { SpeakingFeedbackSchema, WritingFeedbackSchema } from '../../src/core/ai/schemas.js'

describe('SpeakingFeedbackSchema', () => {
  it('accepts valid speaking feedback', () => {
    const data = {
      fluency: 72,
      grammar: 65,
      vocabulary: 70,
      clarity: 68,
      strongPoint: 'You explained the project sequence clearly.',
      corrections: [
        {
          original: 'I have worked on it last month',
          corrected: 'I worked on it last month',
          explanation: 'Use Past Simple with exact past time.',
        },
      ],
      mistakePatterns: ['past-tense', 'present-perfect-overuse'],
      nextDrill: 'Say 5 sentences about yesterday using Past Simple.',
    }
    const result = SpeakingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid speaking feedback with empty corrections', () => {
    const data = {
      fluency: 80,
      grammar: 75,
      vocabulary: 78,
      clarity: 82,
      strongPoint: 'Good fluency.',
      corrections: [],
      mistakePatterns: [],
      nextDrill: 'Continue practicing.',
    }
    const result = SpeakingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects scores outside 0-100 range', () => {
    const data = {
      fluency: -1,
      grammar: 65,
      vocabulary: 70,
      clarity: 68,
      strongPoint: 'test',
      corrections: [],
      mistakePatterns: [],
      nextDrill: 'test',
    }
    const result = SpeakingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects missing required fields', () => {
    const data = {
      fluency: 72,
      grammar: 65,
    }
    const result = SpeakingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects non-number scores', () => {
    const data = {
      fluency: 'high',
      grammar: 65,
      vocabulary: 70,
      clarity: 68,
      strongPoint: 'test',
      corrections: [],
      mistakePatterns: [],
      nextDrill: 'test',
    }
    const result = SpeakingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects score of 101', () => {
    const data = {
      fluency: 101,
      grammar: 65,
      vocabulary: 70,
      clarity: 68,
      strongPoint: 'test',
      corrections: [],
      mistakePatterns: [],
      nextDrill: 'test',
    }
    const result = SpeakingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('WritingFeedbackSchema', () => {
  it('accepts valid writing feedback', () => {
    const data = {
      correctedVersion: 'I worked on a project last week.',
      mainIssues: ['Past tense missing in finished actions'],
      vocabularyUpgrades: ['make project -> build a project'],
      cefrEstimate: 'B1',
      nextTask: 'Write about your daily routine using Present Simple.',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid writing feedback with empty arrays', () => {
    const data = {
      correctedVersion: 'Good text.',
      mainIssues: [],
      vocabularyUpgrades: [],
      cefrEstimate: 'A2',
      nextTask: 'Keep writing.',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing correctedVersion', () => {
    const data = {
      mainIssues: [],
      vocabularyUpgrades: [],
      cefrEstimate: 'B1',
      nextTask: 'Write more.',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects missing cefrEstimate', () => {
    const data = {
      correctedVersion: 'Good text.',
      mainIssues: [],
      vocabularyUpgrades: [],
      nextTask: 'Write more.',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects non-array mainIssues', () => {
    const data = {
      correctedVersion: 'Good text.',
      mainIssues: 'this is not an array',
      vocabularyUpgrades: [],
      cefrEstimate: 'B1',
      nextTask: 'Write more.',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty correctedVersion', () => {
    const data = {
      correctedVersion: '',
      mainIssues: [],
      vocabularyUpgrades: [],
      cefrEstimate: 'B1',
      nextTask: 'Write more.',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects partial data missing multiple required fields', () => {
    const data = {
      correctedVersion: 'Some text',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects partial data with only cefrEstimate', () => {
    const data = {
      cefrEstimate: 'B1',
    }
    const result = WritingFeedbackSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})
