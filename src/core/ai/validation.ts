import { generateText } from 'ai'
import { createEnglishModel } from './provider.js'
import {
  buildRewriteEvaluationPrompt,
  buildTranslationEvaluationPrompt,
  buildGrammarScorePrompt,
  buildSemanticSimilarityPrompt,
} from './prompts.js'
import {
  RewriteEvaluationSchema,
  TranslationEvaluationSchema,
  GrammarScoreSchema,
  SemanticSimilaritySchema,
} from './schemas.js'
import type { RewriteEvaluation, TranslationEvaluation, GrammarScore, SemanticSimilarity } from './schemas.js'

export async function getRewriteEvaluation(
  original: string,
  rewrite: string,
  level: string,
): Promise<{ success: boolean; data?: RewriteEvaluation; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildRewriteEvaluationPrompt(original, rewrite, level)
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

  const validated = RewriteEvaluationSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function getTranslationEvaluation(
  sourceText: string,
  translation: string,
  sourceLang: string,
  targetLang: string,
  level: string,
): Promise<{ success: boolean; data?: TranslationEvaluation; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildTranslationEvaluationPrompt(sourceText, translation, sourceLang, targetLang, level)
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

  const validated = TranslationEvaluationSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function getGrammarScore(
  sentence: string,
  level: string,
): Promise<{ success: boolean; data?: GrammarScore; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildGrammarScorePrompt(sentence, level)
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

  const validated = GrammarScoreSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}

export async function getSemanticSimilarity(
  textA: string,
  textB: string,
): Promise<{ success: boolean; data?: SemanticSimilarity; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildSemanticSimilarityPrompt(textA, textB)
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

  const validated = SemanticSimilaritySchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  return { success: true, data: validated.data }
}
