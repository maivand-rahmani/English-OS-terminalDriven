import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'
import { SkillTrackSchema } from '../schemas/common.js'
import type { SkillTrack } from '../schemas/common.js'

// ── Schemas ──

export const TemplateParameterSchema = z.object({
  name: z.string(),
  type: z.enum(['string', 'string[]', 'number', 'concept']),
  required: z.boolean(),
  defaultValue: z.union([z.string(), z.array(z.string()), z.number()]).optional(),
  description: z.string(),
})

export type TemplateParameter = z.infer<typeof TemplateParameterSchema>

export const AnswerAlternativeSchema = z.object({
  answer: z.union([z.string(), z.array(z.string())]),
  explanation: z.string().optional(),
  preferred: z.boolean().default(false),
})

export type AnswerAlternative = z.infer<typeof AnswerAlternativeSchema>

export const DistractorSchema = z.object({
  text: z.string(),
  explanation: z.string(),
  targetMisunderstanding: z.string(),
})

export type Distractor = z.infer<typeof DistractorSchema>

export const InstructionVariantSchema = z.object({
  language: z.string(),
  text: z.string(),
})

export type InstructionVariant = z.infer<typeof InstructionVariantSchema>

const ExerciseTypeEnum = z.enum([
  'multiple-choice', 'fill-blank', 'rewrite', 'translate',
  'free-answer', 'shadowing', 'monologue', 'writing',
])

export const TemplateDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  exerciseType: ExerciseTypeEnum,
  description: z.string(),
  parameters: z.array(TemplateParameterSchema),
  instructions: z.array(InstructionVariantSchema),
  skillAffinity: z.record(SkillTrackSchema, z.number()),
  difficultyBase: z.number().int().min(1).max(10),
  tags: z.array(z.string()),
})

export type TemplateDefinition = z.infer<typeof TemplateDefinitionSchema>

export const TemplateInstanceSchema = z.object({
  templateId: z.string(),
  exerciseId: z.string(),
  parameters: z.record(z.string(), z.union([z.string(), z.array(z.string()), z.number()])),
  difficulty: z.number().int().min(1).max(10),
  concepts: z.array(z.string()),
  prompt: z.string(),
  answer: AnswerAlternativeSchema.optional(),
  alternatives: z.array(AnswerAlternativeSchema),
  distractors: z.array(DistractorSchema),
})

export type TemplateInstance = z.infer<typeof TemplateInstanceSchema>

// ── ExerciseTemplateRegistry ──

export class ExerciseTemplateRegistry {
  private _templates = new Map<string, TemplateDefinition>()

  defineTemplate(def: TemplateDefinition): void {
    const parsed = TemplateDefinitionSchema.parse(def)
    this._templates.set(parsed.id, parsed)
  }

  getTemplate(id: string): TemplateDefinition | undefined {
    return this._templates.get(id)
  }

  listTemplates(): TemplateDefinition[] {
    return Array.from(this._templates.values())
  }

  getByType(type: string): TemplateDefinition[] {
    return this.listTemplates().filter(t => t.exerciseType === type)
  }

  getBySkill(skill: SkillTrack): TemplateDefinition[] {
    return this.listTemplates()
      .filter(t => skill in t.skillAffinity)
      .sort((a, b) => (b.skillAffinity[skill] ?? 0) - (a.skillAffinity[skill] ?? 0))
  }

  has(id: string): boolean {
    return this._templates.has(id)
  }

  count(): number {
    return this._templates.size
  }

  instantiate(
    templateId: string,
    params: Record<string, string | string[] | number>,
    overrides?: {
      exerciseId?: string
      difficulty?: number
      concepts?: string[]
      answer?: AnswerAlternative
      alternatives?: AnswerAlternative[]
      distractors?: Distractor[]
    },
  ): TemplateInstance {
    const template = this._templates.get(templateId)
    if (!template) {
      throw new Error(`Template not found: "${templateId}"`)
    }

    for (const param of template.parameters) {
      if (param.required && !(param.name in params)) {
        throw new Error(`Missing required parameter: "${param.name}"`)
      }
    }

    const resolvedParams: Record<string, string | string[] | number> = { ...params }
    for (const param of template.parameters) {
      if (!(param.name in resolvedParams) && param.defaultValue !== undefined) {
        resolvedParams[param.name] = param.defaultValue
      }
    }

    const prompt = this.resolvePrompt(template, resolvedParams)

    const instance: TemplateInstance = {
      templateId,
      exerciseId: overrides?.exerciseId ?? `ex-${templateId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      parameters: resolvedParams,
      difficulty: overrides?.difficulty ?? template.difficultyBase,
      concepts: overrides?.concepts ?? [],
      prompt,
      answer: overrides?.answer,
      alternatives: overrides?.alternatives ?? [],
      distractors: overrides?.distractors ?? [],
    }

    return TemplateInstanceSchema.parse(instance)
  }

  resolvePrompt(
    templateOrId: TemplateDefinition | string,
    params: Record<string, string | string[] | number>,
  ): string {
    const template = typeof templateOrId === 'string'
      ? this._templates.get(templateOrId)
      : templateOrId

    if (!template) {
      throw new Error(`Template not found for resolvePrompt`)
    }

    const englishInstruction = template.instructions.find(i => i.language === 'en')
    if (!englishInstruction) {
      throw new Error(`No English instruction found for template "${template.id}"`)
    }

    let text = englishInstruction.text
    for (const [key, value] of Object.entries(params)) {
      const replacement = Array.isArray(value) ? value.join(', ') : String(value)
      text = text.replaceAll(`{{${key}}}`, replacement)
    }

    return text
  }

  validateInstance(instance: TemplateInstance): string[] {
    const errors: string[] = []

    const parsed = TemplateInstanceSchema.safeParse(instance)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(`${issue.path.join('.')}: ${issue.message}`)
      }
    }

    if (!instance.templateId) {
      errors.push('templateId is required')
    }

    if (!instance.exerciseId) {
      errors.push('exerciseId is required')
    }

    if (!instance.prompt) {
      errors.push('prompt is required')
    }

    const difficulty = instance.difficulty
    if (difficulty < 1 || difficulty > 10 || !Number.isInteger(difficulty)) {
      errors.push('difficulty must be an integer between 1 and 10')
    }

    return errors
  }

  removeTemplate(id: string): boolean {
    return this._templates.delete(id)
  }
}

// ── Module-level singleton ──

let _instance: ExerciseTemplateRegistry | null = null

export function initExerciseTemplateRegistry(): ExerciseTemplateRegistry {
  if (!_instance) {
    _instance = new ExerciseTemplateRegistry()
  }
  return _instance
}

export function getExerciseTemplateRegistry(): ExerciseTemplateRegistry {
  if (!_instance) {
    throw new Error('ExerciseTemplateRegistry not initialized. Call initExerciseTemplateRegistry() first.')
  }
  return _instance
}

export function hasExerciseTemplateRegistry(): boolean {
  return _instance !== null
}

export function resetExerciseTemplateRegistry(): void {
  _instance = null
}

// ── Built-in templates factory ──

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

export function createBuiltinTemplates(): ExerciseTemplateRegistry {
  const registry = new ExerciseTemplateRegistry()
  const jsonPath = resolve(__dirname, 'data', 'exercise-templates.json')
  const raw = readFileSync(jsonPath, 'utf-8')
  const templates: TemplateDefinition[] = JSON.parse(raw)

  for (const def of templates) {
    registry.defineTemplate(def)
  }

  return registry
}
