import { z } from 'zod'

export const SpeakingFeedbackSchema = z.object({
  fluency: z.number().min(0).max(100),
  grammar: z.number().min(0).max(100),
  vocabulary: z.number().min(0).max(100),
  clarity: z.number().min(0).max(100),
  strongPoint: z.string(),
  corrections: z.array(z.object({
    original: z.string(),
    corrected: z.string(),
    explanation: z.string(),
  })),
  mistakePatterns: z.array(z.string()),
  nextDrill: z.string(),
})

export type SpeakingFeedback = z.infer<typeof SpeakingFeedbackSchema>

export const WritingFeedbackSchema = z.object({
  correctedVersion: z.string(),
  mainIssues: z.array(z.string()),
  vocabularyUpgrades: z.array(z.string()),
  cefrEstimate: z.string(),
  nextTask: z.string(),
})

export type WritingFeedback = z.infer<typeof WritingFeedbackSchema>

// ── AI Exercise Generation Schemas ──

export const MCQDistractorSchema = z.object({
  question: z.string().min(1),
  correctAnswer: z.string().min(1),
  distractors: z.array(z.string().min(1)).min(1),
  conceptId: z.string().min(1),
  difficulty: z.number().int().min(1).max(10),
})
export type MCQDistractor = z.infer<typeof MCQDistractorSchema>

export const GeneratedExampleSchema = z.object({
  conceptId: z.string().min(1),
  examples: z.array(z.object({
    sentence: z.string().min(1),
    translation: z.string().optional(),
    explanation: z.string().min(1),
    difficulty: z.number().int().min(1).max(10),
  })).min(1),
})
export type GeneratedExample = z.infer<typeof GeneratedExampleSchema>

export const ParaphraseSchema = z.object({
  original: z.string().min(1),
  paraphrases: z.array(z.object({
    text: z.string().min(1),
    styleNotes: z.string(),
    difficulty: z.number().int().min(1).max(10),
  })).min(1),
})
export type Paraphrase = z.infer<typeof ParaphraseSchema>

export const PracticeVariantSchema = z.object({
  originalExerciseId: z.string().min(1),
  type: z.enum(['grammar-drill', 'transformation', 'fill-blank', 'rewrite', 'comprehension']),
  variants: z.array(z.object({
    prompt: z.string().min(1),
    answers: z.array(z.string()),
    difficulty: z.number().int().min(1).max(10),
    hints: z.array(z.string()),
  })).min(1),
})
export type PracticeVariant = z.infer<typeof PracticeVariantSchema>

export const ReviewExerciseSchema = z.object({
  conceptIds: z.array(z.string()).min(1),
  exercise: z.object({
    type: z.enum(['multiple-choice', 'fill-blank', 'rewrite', 'matching']),
    prompt: z.string().min(1),
    answers: z.array(z.string()).min(1),
    explanation: z.string().min(1),
  }),
  sourceMistakes: z.array(z.string()),
})
export type ReviewExercise = z.infer<typeof ReviewExerciseSchema>

// ── Semantic Validation Schemas ──

export const RewriteEvaluationSchema = z.object({
  original: z.string().min(1),
  rewrite: z.string().min(1),
  isEquivalent: z.boolean(),
  confidence: z.number().min(0).max(1),
  differences: z.array(z.string()),
  equivalenceScore: z.number().min(0).max(1),
})
export type RewriteEvaluation = z.infer<typeof RewriteEvaluationSchema>

export const TranslationEvaluationSchema = z.object({
  sourceText: z.string().min(1),
  translation: z.string().min(1),
  isEquivalent: z.boolean(),
  confidence: z.number().min(0).max(1),
  meaningPreserved: z.boolean(),
  grammarIssues: z.array(z.string()),
  accuracyScore: z.number().min(0).max(1),
})
export type TranslationEvaluation = z.infer<typeof TranslationEvaluationSchema>

export const GrammarScoreSchema = z.object({
  originalSentence: z.string().min(1),
  score: z.number().min(0).max(100),
  errors: z.array(z.object({
    location: z.string(),
    type: z.string(),
    explanation: z.string(),
    correction: z.string(),
  })),
  overallFeedback: z.string(),
  grammarScore: z.number().min(0).max(100),
})
export type GrammarScore = z.infer<typeof GrammarScoreSchema>

export const SemanticSimilaritySchema = z.object({
  textA: z.string().min(1),
  textB: z.string().min(1),
  similarityScore: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  keyDifferences: z.array(z.string()),
})
export type SemanticSimilarity = z.infer<typeof SemanticSimilaritySchema>
