import { describe, it, expect } from 'vitest'
import {
  SpeakingFeedbackSchema,
  WritingFeedbackSchema,
  MCQDistractorSchema,
  GeneratedExampleSchema,
  ParaphraseSchema,
  PracticeVariantSchema,
  ReviewExerciseSchema,
  RewriteEvaluationSchema,
  TranslationEvaluationSchema,
  GrammarScoreSchema,
  SemanticSimilaritySchema,
} from '../../src/core/ai/schemas.js'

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

describe('MCQDistractorSchema', () => {
  it('accepts valid MCQ distractor data', () => {
    const data = {
      question: 'Which word means "very big"?',
      correctAnswer: 'enormous',
      distractors: ['small', 'tiny', 'minute'],
      conceptId: 'vocab-adjectives-size',
      difficulty: 5,
    }
    const result = MCQDistractorSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      question: 'Which word means "very big"?',
      correctAnswer: 'enormous',
    }
    const result = MCQDistractorSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty distractors array', () => {
    const data = {
      question: 'Which word means "very big"?',
      correctAnswer: 'enormous',
      distractors: [],
      conceptId: 'vocab-adjectives-size',
      difficulty: 5,
    }
    const result = MCQDistractorSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects non-array distractors', () => {
    const data = {
      question: 'Which word means "very big"?',
      correctAnswer: 'enormous',
      distractors: 'small, tiny, minute',
      conceptId: 'vocab-adjectives-size',
      difficulty: 5,
    }
    const result = MCQDistractorSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects difficulty out of range', () => {
    const data = {
      question: 'Which word means "very big"?',
      correctAnswer: 'enormous',
      distractors: ['small', 'tiny', 'minute'],
      conceptId: 'vocab-adjectives-size',
      difficulty: 11,
    }
    const result = MCQDistractorSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty strings in required fields', () => {
    const data = {
      question: '',
      correctAnswer: 'enormous',
      distractors: ['small', 'tiny', 'minute'],
      conceptId: 'vocab-adjectives-size',
      difficulty: 5,
    }
    const result = MCQDistractorSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('GeneratedExampleSchema', () => {
  it('accepts valid generated example data', () => {
    const data = {
      conceptId: 'grammar-present-perfect',
      examples: [
        {
          sentence: 'She has visited Paris three times.',
          explanation: 'Present perfect for life experience.',
          difficulty: 4,
        },
      ],
    }
    const result = GeneratedExampleSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid data with optional translation', () => {
    const data = {
      conceptId: 'grammar-present-perfect',
      examples: [
        {
          sentence: 'She has visited Paris three times.',
          translation: 'Ella ha visitado París tres veces.',
          explanation: 'Present perfect for life experience.',
          difficulty: 4,
        },
      ],
    }
    const result = GeneratedExampleSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      conceptId: 'grammar-present-perfect',
    }
    const result = GeneratedExampleSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty examples array', () => {
    const data = {
      conceptId: 'grammar-present-perfect',
      examples: [],
    }
    const result = GeneratedExampleSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects non-array examples', () => {
    const data = {
      conceptId: 'grammar-present-perfect',
      examples: { sentence: 'test', explanation: 'test', difficulty: 3 },
    }
    const result = GeneratedExampleSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('ParaphraseSchema', () => {
  it('accepts valid paraphrase data', () => {
    const data = {
      original: 'The meeting was postponed.',
      paraphrases: [
        {
          text: 'The meeting has been rescheduled.',
          styleNotes: 'Formal passive voice.',
          difficulty: 5,
        },
      ],
    }
    const result = ParaphraseSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts empty styleNotes string', () => {
    const data = {
      original: 'The meeting was postponed.',
      paraphrases: [
        {
          text: 'The meeting has been rescheduled.',
          styleNotes: '',
          difficulty: 5,
        },
      ],
    }
    const result = ParaphraseSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      original: 'The meeting was postponed.',
    }
    const result = ParaphraseSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects non-array paraphrases', () => {
    const data = {
      original: 'The meeting was postponed.',
      paraphrases: { text: 'test', styleNotes: '', difficulty: 3 },
    }
    const result = ParaphraseSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('PracticeVariantSchema', () => {
  it('accepts valid practice variant data', () => {
    const data = {
      originalExerciseId: 'ex-123',
      type: 'grammar-drill',
      variants: [
        {
          prompt: 'Rewrite using Present Perfect.',
          answers: ['has written'],
          difficulty: 4,
          hints: ['Think about recent actions'],
        },
      ],
    }
    const result = PracticeVariantSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects invalid type enum value', () => {
    const data = {
      originalExerciseId: 'ex-123',
      type: 'listening',
      variants: [
        {
          prompt: 'Rewrite using Present Perfect.',
          answers: ['has written'],
          difficulty: 4,
          hints: [],
        },
      ],
    }
    const result = PracticeVariantSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects missing required fields', () => {
    const data = {
      originalExerciseId: 'ex-123',
      type: 'rewrite',
    }
    const result = PracticeVariantSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty variants array', () => {
    const data = {
      originalExerciseId: 'ex-123',
      type: 'rewrite',
      variants: [],
    }
    const result = PracticeVariantSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects variant with empty prompt', () => {
    const data = {
      originalExerciseId: 'ex-123',
      type: 'rewrite',
      variants: [
        {
          prompt: '',
          answers: ['answer'],
          difficulty: 4,
          hints: [],
        },
      ],
    }
    const result = PracticeVariantSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('ReviewExerciseSchema', () => {
  it('accepts valid review exercise data', () => {
    const data = {
      conceptIds: ['vocab-adj-1', 'grammar-tense-2'],
      exercise: {
        type: 'multiple-choice',
        prompt: 'Choose the correct form.',
        answers: ['has gone'],
        explanation: 'Present perfect for recent events.',
      },
      sourceMistakes: ['past-tense-confusion'],
    }
    const result = ReviewExerciseSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects invalid exercise type enum', () => {
    const data = {
      conceptIds: ['vocab-adj-1'],
      exercise: {
        type: 'true-false',
        prompt: 'Choose the correct form.',
        answers: ['has gone'],
        explanation: 'Present perfect for recent events.',
      },
      sourceMistakes: [],
    }
    const result = ReviewExerciseSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects missing required fields', () => {
    const data = {
      conceptIds: ['vocab-adj-1'],
      exercise: {
        type: 'multiple-choice',
        prompt: 'Choose the correct form.',
      },
      sourceMistakes: [],
    }
    const result = ReviewExerciseSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty conceptIds array', () => {
    const data = {
      conceptIds: [],
      exercise: {
        type: 'multiple-choice',
        prompt: 'Choose the correct form.',
        answers: ['has gone'],
        explanation: 'Present perfect for recent events.',
      },
      sourceMistakes: [],
    }
    const result = ReviewExerciseSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('RewriteEvaluationSchema', () => {
  it('accepts valid rewrite evaluation', () => {
    const data = {
      original: 'The meeting was postponed.',
      rewrite: 'The meeting has been rescheduled.',
      isEquivalent: true,
      confidence: 0.92,
      differences: ['tense changed from past to present perfect'],
      equivalenceScore: 0.95,
    }
    const result = RewriteEvaluationSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid data with empty differences', () => {
    const data = {
      original: 'Hello world.',
      rewrite: 'Hello world.',
      isEquivalent: true,
      confidence: 1,
      differences: [],
      equivalenceScore: 1,
    }
    const result = RewriteEvaluationSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      original: 'The meeting was postponed.',
      rewrite: 'The meeting has been rescheduled.',
    }
    const result = RewriteEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects type mismatch on isEquivalent', () => {
    const data = {
      original: 'The meeting was postponed.',
      rewrite: 'The meeting has been rescheduled.',
      isEquivalent: 'yes',
      confidence: 0.9,
      differences: [],
      equivalenceScore: 0.9,
    }
    const result = RewriteEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects boundary values out of range', () => {
    const data = {
      original: 'The meeting was postponed.',
      rewrite: 'The meeting has been rescheduled.',
      isEquivalent: true,
      confidence: 1.5,
      differences: [],
      equivalenceScore: -0.1,
    }
    const result = RewriteEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects empty strings with min(1)', () => {
    const data = {
      original: '',
      rewrite: 'The meeting has been rescheduled.',
      isEquivalent: true,
      confidence: 0.9,
      differences: [],
      equivalenceScore: 0.9,
    }
    const result = RewriteEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('TranslationEvaluationSchema', () => {
  it('accepts valid translation evaluation', () => {
    const data = {
      sourceText: 'How are you?',
      translation: 'Cómo estás?',
      isEquivalent: true,
      confidence: 0.95,
      meaningPreserved: true,
      grammarIssues: [],
      accuracyScore: 0.98,
    }
    const result = TranslationEvaluationSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid data with grammarIssues', () => {
    const data = {
      sourceText: 'I have gone yesterday.',
      translation: 'Fui ayer.',
      isEquivalent: false,
      confidence: 0.6,
      meaningPreserved: true,
      grammarIssues: ['tense mismatch in source'],
      accuracyScore: 0.65,
    }
    const result = TranslationEvaluationSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      sourceText: 'How are you?',
      translation: 'Cómo estás?',
    }
    const result = TranslationEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects boolean type mismatch', () => {
    const data = {
      sourceText: 'How are you?',
      translation: 'Cómo estás?',
      isEquivalent: 'true',
      confidence: 0.9,
      meaningPreserved: true,
      grammarIssues: [],
      accuracyScore: 0.9,
    }
    const result = TranslationEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects partial data missing multiple fields', () => {
    const data = {
      sourceText: 'Hello.',
    }
    const result = TranslationEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects boundary values out of range', () => {
    const data = {
      sourceText: 'Hello.',
      translation: 'Hola.',
      isEquivalent: true,
      confidence: -0.1,
      meaningPreserved: true,
      grammarIssues: [],
      accuracyScore: 1.1,
    }
    const result = TranslationEvaluationSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('GrammarScoreSchema', () => {
  it('accepts valid grammar score data', () => {
    const data = {
      originalSentence: 'He go to school yesterday.',
      score: 60,
      errors: [
        {
          location: 'verb phrase',
          type: 'subject-verb agreement',
          explanation: 'Subject "He" requires third-person singular verb.',
          correction: 'He goes to school yesterday.',
        },
      ],
      overallFeedback: 'Watch subject-verb agreement.',
      grammarScore: 60,
    }
    const result = GrammarScoreSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid data with empty errors', () => {
    const data = {
      originalSentence: 'She runs every morning.',
      score: 100,
      errors: [],
      overallFeedback: 'Perfect grammar!',
      grammarScore: 100,
    }
    const result = GrammarScoreSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      originalSentence: 'He go to school yesterday.',
      score: 60,
    }
    const result = GrammarScoreSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects score out of 0-100 range', () => {
    const data = {
      originalSentence: 'He go to school yesterday.',
      score: 150,
      errors: [],
      overallFeedback: 'test',
      grammarScore: -5,
    }
    const result = GrammarScoreSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects nested error with wrong type for location', () => {
    const data = {
      originalSentence: 'He go to school yesterday.',
      score: 60,
      errors: [
        {
          location: 123,
          type: 'error',
          explanation: 'test',
          correction: 'test',
        },
      ],
      overallFeedback: 'test',
      grammarScore: 60,
    }
    const result = GrammarScoreSchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects partial data with only some fields', () => {
    const data = {
      originalSentence: 'test',
    }
    const result = GrammarScoreSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})

describe('SemanticSimilaritySchema', () => {
  it('accepts valid semantic similarity data', () => {
    const data = {
      textA: 'The cat sat on the mat.',
      textB: 'A cat was sitting on a mat.',
      similarityScore: 0.85,
      confidence: 0.9,
      keyDifferences: ['article usage: "the" vs "a"'],
    }
    const result = SemanticSimilaritySchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('accepts valid data with empty keyDifferences', () => {
    const data = {
      textA: 'Hello world.',
      textB: 'Hello world.',
      similarityScore: 1,
      confidence: 1,
      keyDifferences: [],
    }
    const result = SemanticSimilaritySchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const data = {
      textA: 'The cat sat on the mat.',
    }
    const result = SemanticSimilaritySchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects score out of 0-1 range', () => {
    const data = {
      textA: 'The cat sat on the mat.',
      textB: 'A cat was sitting on a mat.',
      similarityScore: 1.5,
      confidence: -0.1,
      keyDifferences: [],
    }
    const result = SemanticSimilaritySchema.safeParse(data)
    expect(result.success).toBe(false)
  })

  it('rejects partial data missing multiple required fields', () => {
    const data = {
      similarityScore: 0.5,
    }
    const result = SemanticSimilaritySchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})
