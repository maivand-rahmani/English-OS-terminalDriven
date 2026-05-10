import { generateText } from 'ai'
import { createEnglishModel } from './provider.js'
import {
  buildMCQDistractorPrompt,
  buildExampleGenerationPrompt,
  buildParaphrasePrompt,
  buildPracticeVariantPrompt,
  buildReviewExercisePrompt,
} from './prompts.js'
import {
  MCQDistractorSchema,
  GeneratedExampleSchema,
  ParaphraseSchema,
  PracticeVariantSchema,
  ReviewExerciseSchema,
} from './schemas.js'
import type { MCQDistractor, GeneratedExample, Paraphrase, PracticeVariant, ReviewExercise } from './schemas.js'

export async function generateMCQDistractors(
  question: string,
  correctAnswer: string,
  conceptId: string,
  level: string,
  count: number,
): Promise<{ success: boolean; data?: MCQDistractor; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildMCQDistractorPrompt(question, correctAnswer, conceptId, level, count)
    const result = await generateText({ model, prompt, temperature: 0.3 })
    rawText = result.text
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return { success: false, error: `AI request failed: ${msg}` }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { success: false, error: 'AI returned invalid JSON. Please try again.' }
  }

  const validated = MCQDistractorSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function generateExamples(
  conceptId: string,
  conceptName: string,
  level: string,
  count: number,
): Promise<{ success: boolean; data?: GeneratedExample; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildExampleGenerationPrompt(conceptId, conceptName, level, count)
    const result = await generateText({ model, prompt, temperature: 0.3 })
    rawText = result.text
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return { success: false, error: `AI request failed: ${msg}` }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { success: false, error: 'AI returned invalid JSON. Please try again.' }
  }

  const validated = GeneratedExampleSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function generateParaphrases(
  original: string,
  level: string,
  count: number,
): Promise<{ success: boolean; data?: Paraphrase; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildParaphrasePrompt(original, level, count)
    const result = await generateText({ model, prompt, temperature: 0.3 })
    rawText = result.text
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return { success: false, error: `AI request failed: ${msg}` }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { success: false, error: 'AI returned invalid JSON. Please try again.' }
  }

  const validated = ParaphraseSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function generatePracticeVariants(
  originalExerciseType: string,
  originalPrompt: string,
  conceptId: string,
  level: string,
  count: number,
): Promise<{ success: boolean; data?: PracticeVariant; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildPracticeVariantPrompt(originalExerciseType, originalPrompt, conceptId, level, count)
    const result = await generateText({ model, prompt, temperature: 0.3 })
    rawText = result.text
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return { success: false, error: `AI request failed: ${msg}` }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { success: false, error: 'AI returned invalid JSON. Please try again.' }
  }

  const validated = PracticeVariantSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function generateReviewExercise(
  conceptIds: string[],
  mistakesDescription: string,
  level: string,
): Promise<{ success: boolean; data?: ReviewExercise; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildReviewExercisePrompt(conceptIds, mistakesDescription, level)
    const result = await generateText({ model, prompt, temperature: 0.3 })
    rawText = result.text
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return { success: false, error: `AI request failed: ${msg}` }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { success: false, error: 'AI returned invalid JSON. Please try again.' }
  }

  const validated = ReviewExerciseSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}
