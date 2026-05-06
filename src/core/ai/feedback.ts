import { generateText } from 'ai'
import { nanoid } from 'nanoid'
import { createEnglishModel } from './provider.js'
import { buildSpeakingFeedbackPrompt, buildWritingFeedbackPrompt, buildGrammarExplanationPrompt } from './prompts.js'
import { SpeakingFeedbackSchema, WritingFeedbackSchema } from './schemas.js'
import type { SpeakingFeedback, WritingFeedback } from './schemas.js'
import type { Mistake } from '../schemas/progress.js'

export async function getSpeakingFeedback(
  transcript: string,
  level: string,
  promptDescription: string,
): Promise<{ success: boolean; feedback?: SpeakingFeedback; mistakes?: Mistake[]; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildSpeakingFeedbackPrompt(transcript, level, promptDescription)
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

  const validated = SpeakingFeedbackSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  const mistakes: Mistake[] = validated.data.corrections.map((c) => ({
    id: nanoid(),
    date: new Date().toISOString(),
    track: 'speaking' as const,
    level: level as any,
    original: c.original,
    correction: c.corrected,
    explanation: c.explanation,
    patternTags: validated.data.mistakePatterns.slice(0, 3),
    severity: 'medium' as const,
    resolved: false,
  }))

  return { success: true, feedback: validated.data, mistakes }
}

export async function getWritingFeedback(
  text: string,
  level: string,
  task: string,
): Promise<{ success: boolean; feedback?: WritingFeedback; mistakes?: Mistake[]; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured. Set ENGLISH_OS_API_KEY.' }
  }

  let rawText: string
  try {
    const prompt = buildWritingFeedbackPrompt(text, level, task)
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

  const validated = WritingFeedbackSchema.safeParse(parsed)
  if (!validated.success) {
    return { success: false, error: 'AI response failed validation.' }
  }

  const mistakes: Mistake[] = validated.data.mainIssues.map((issue) => ({
    id: nanoid(),
    date: new Date().toISOString(),
    track: 'writing' as const,
    level: level as any,
    original: '',
    correction: '',
    explanation: issue,
    patternTags: ['writing'],
    severity: 'medium' as const,
    resolved: false,
  }))

  return { success: true, feedback: validated.data, mistakes }
}

export async function getGrammarExplanation(topic: string, level: string): Promise<{ success: boolean; explanation?: string; error?: string }> {
  const model = createEnglishModel()
  if (!model) {
    return { success: false, error: 'AI not configured' }
  }

  try {
    const prompt = buildGrammarExplanationPrompt(topic, level)
    const result = await generateText({ model, prompt, temperature: 0.3 })
    return { success: true, explanation: result.text }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}
