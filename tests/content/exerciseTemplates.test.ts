import { describe, it, expect, beforeEach } from 'vitest'
import {
  TemplateParameterSchema,
  AnswerAlternativeSchema,
  DistractorSchema,
  TemplateDefinitionSchema,
  TemplateInstanceSchema,
  ExerciseTemplateRegistry,
  resetExerciseTemplateRegistry,
  initExerciseTemplateRegistry,
  getExerciseTemplateRegistry,
  hasExerciseTemplateRegistry,
  createBuiltinTemplates,
} from '../../src/core/content/exerciseTemplates.js'
import type { TemplateDefinition, TemplateInstance, AnswerAlternative, Distractor } from '../../src/core/content/exerciseTemplates.js'
import type { SkillTrack } from '../../src/core/schemas/common.js'

// ── Helpers ──

function makeTemplateDef(overrides?: Partial<TemplateDefinition>): TemplateDefinition {
  return {
    id: 'test-template',
    name: 'Test Template',
    exerciseType: 'multiple-choice',
    description: 'A test template',
    parameters: [
      { name: 'prompt', type: 'string', required: true, description: 'The question prompt' },
      { name: 'context', type: 'string', required: false, defaultValue: 'none', description: 'Optional context' },
    ],
    instructions: [
      { language: 'en', text: 'Test: {{prompt}} (context: {{context}})' },
    ],
    skillAffinity: { grammar: 0.8, vocabulary: 0.6, listening: 0.2, speaking: 0.2, writing: 0.2 },
    difficultyBase: 5,
    tags: ['test'],
    ...overrides,
  }
}

function makeValidInstance(overrides?: Partial<TemplateInstance>): TemplateInstance {
  return {
    templateId: 'test-template',
    exerciseId: 'ex-test-123',
    parameters: { prompt: 'What is 2+2?', context: 'math' },
    difficulty: 5,
    concepts: ['math'],
    prompt: 'Test: What is 2+2? (context: math)',
    answer: { answer: '4', preferred: true },
    alternatives: [],
    distractors: [],
    ...overrides,
  }
}

// ── Schema validation ──

describe('TemplateParameterSchema', () => {
  it('accepts a valid parameter', () => {
    const result = TemplateParameterSchema.safeParse({
      name: 'prompt',
      type: 'string',
      required: true,
      description: 'The prompt',
    })
    expect(result.success).toBe(true)
  })

  it('accepts a parameter with default value', () => {
    const result = TemplateParameterSchema.safeParse({
      name: 'minWords',
      type: 'number',
      required: false,
      defaultValue: 30,
      description: 'Min word count',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid type', () => {
    const result = TemplateParameterSchema.safeParse({
      name: 'bad',
      type: 'boolean',
      required: true,
      description: 'x',
    })
    expect(result.success).toBe(false)
  })
})

describe('AnswerAlternativeSchema', () => {
  it('accepts a valid answer alternative', () => {
    const result = AnswerAlternativeSchema.safeParse({
      answer: 'correct answer',
      explanation: 'Why it is correct',
    })
    expect(result.success).toBe(true)
  })

  it('defaults preferred to false', () => {
    const result = AnswerAlternativeSchema.parse({
      answer: 'answer',
    })
    expect(result.preferred).toBe(false)
  })

  it('accepts array answer', () => {
    const result = AnswerAlternativeSchema.safeParse({
      answer: ['option1', 'option2'],
      preferred: true,
    })
    expect(result.success).toBe(true)
  })
})

describe('DistractorSchema', () => {
  it('accepts a valid distractor', () => {
    const result = DistractorSchema.safeParse({
      text: 'wrong answer',
      explanation: 'Common error',
      targetMisunderstanding: 'Confuses X with Y',
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing fields', () => {
    const result = DistractorSchema.safeParse({ text: 'only text' })
    expect(result.success).toBe(false)
  })
})

describe('TemplateDefinitionSchema', () => {
  it('accepts a valid template definition', () => {
    const result = TemplateDefinitionSchema.safeParse(makeTemplateDef())
    expect(result.success).toBe(true)
  })

  it('rejects difficulty out of range (0)', () => {
    const result = TemplateDefinitionSchema.safeParse(makeTemplateDef({ difficultyBase: 0 }))
    expect(result.success).toBe(false)
  })

  it('rejects difficulty out of range (11)', () => {
    const result = TemplateDefinitionSchema.safeParse(makeTemplateDef({ difficultyBase: 11 }))
    expect(result.success).toBe(false)
  })

  it('rejects invalid exercise type', () => {
    const result = TemplateDefinitionSchema.safeParse(makeTemplateDef({ exerciseType: 'invalid' as any }))
    expect(result.success).toBe(false)
  })

  it('accepts difficulty at boundaries (1, 10)', () => {
    expect(TemplateDefinitionSchema.safeParse(makeTemplateDef({ difficultyBase: 1 })).success).toBe(true)
    expect(TemplateDefinitionSchema.safeParse(makeTemplateDef({ difficultyBase: 10 })).success).toBe(true)
  })
})

describe('TemplateInstanceSchema', () => {
  it('accepts a valid template instance', () => {
    const result = TemplateInstanceSchema.safeParse(makeValidInstance())
    expect(result.success).toBe(true)
  })

  it('rejects difficulty out of range', () => {
    const result = TemplateInstanceSchema.safeParse(makeValidInstance({ difficulty: 0 }))
    expect(result.success).toBe(false)
  })

  it('accepts instance without answer', () => {
    const result = TemplateInstanceSchema.safeParse(makeValidInstance({ answer: undefined }))
    expect(result.success).toBe(true)
  })
})

// ── CRUD ──

describe('ExerciseTemplateRegistry — CRUD', () => {
  it('defineTemplate stores and getTemplate retrieves', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const t = reg.getTemplate('test-template')
    expect(t).toBeDefined()
    expect(t!.name).toBe('Test Template')
  })

  it('defineTemplate overwrites existing template with same ID', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({ name: 'First' }))
    reg.defineTemplate(makeTemplateDef({ name: 'Second' }))
    expect(reg.getTemplate('test-template')!.name).toBe('Second')
  })

  it('getTemplate returns undefined for non-existent ID', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(reg.getTemplate('nonexistent')).toBeUndefined()
  })

  it('has returns correct boolean', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(reg.has('test-template')).toBe(false)
    reg.defineTemplate(makeTemplateDef())
    expect(reg.has('test-template')).toBe(true)
  })

  it('listTemplates returns all templates', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({ id: 'a' }))
    reg.defineTemplate(makeTemplateDef({ id: 'b' }))
    reg.defineTemplate(makeTemplateDef({ id: 'c' }))
    expect(reg.listTemplates().length).toBe(3)
  })

  it('count returns the number of templates', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(reg.count()).toBe(0)
    reg.defineTemplate(makeTemplateDef())
    expect(reg.count()).toBe(1)
  })

  it('removeTemplate deletes and returns true', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    expect(reg.removeTemplate('test-template')).toBe(true)
    expect(reg.has('test-template')).toBe(false)
  })

  it('removeTemplate returns false for non-existent', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(reg.removeTemplate('nonexistent')).toBe(false)
  })
})

// ── getByType ──

describe('ExerciseTemplateRegistry — getByType', () => {
  it('returns templates matching the given type', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({ id: 'mcq1', exerciseType: 'multiple-choice' }))
    reg.defineTemplate(makeTemplateDef({ id: 'writing1', exerciseType: 'writing' }))
    reg.defineTemplate(makeTemplateDef({ id: 'mcq2', exerciseType: 'multiple-choice' }))
    const mcqs = reg.getByType('multiple-choice')
    expect(mcqs.length).toBe(2)
    expect(mcqs.map(t => t.id).sort()).toEqual(['mcq1', 'mcq2'])
  })

  it('returns empty for non-existent type', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({ id: 'a', exerciseType: 'multiple-choice' }))
    expect(reg.getByType('shadowing')).toEqual([])
  })

  it('returns empty for empty registry', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(reg.getByType('multiple-choice')).toEqual([])
  })
})

// ── getBySkill ──

describe('ExerciseTemplateRegistry — getBySkill', () => {
  it('returns templates sorted by skill affinity descending', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({
      id: 'a',
      skillAffinity: { grammar: 0.5, vocabulary: 0.1, listening: 0.1, speaking: 0.1, writing: 0.1 },
    }))
    reg.defineTemplate(makeTemplateDef({
      id: 'b',
      skillAffinity: { grammar: 0.9, vocabulary: 0.1, listening: 0.1, speaking: 0.1, writing: 0.1 },
    }))
    reg.defineTemplate(makeTemplateDef({
      id: 'c',
      skillAffinity: { grammar: 0.3, vocabulary: 0.1, listening: 0.1, speaking: 0.1, writing: 0.1 },
    }))
    const result = reg.getBySkill('grammar')
    expect(result.length).toBe(3)
    expect(result[0].id).toBe('b')
    expect(result[1].id).toBe('a')
    expect(result[2].id).toBe('c')
  })

  it('returns empty for empty registry', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(reg.getBySkill('grammar')).toEqual([])
  })

  it('finds templates by any skill present in skillAffinity', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({
      id: 'a',
      skillAffinity: { grammar: 0.9, vocabulary: 0.1, listening: 0.1, speaking: 0.1, writing: 0.1 },
    }))
    const result = reg.getBySkill('listening')
    expect(result.length).toBe(1)
  })

  it('maintains correct sort order with equal affinities', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({
      id: 'a',
      skillAffinity: { grammar: 0.5, vocabulary: 0.1, listening: 0.1, speaking: 0.1, writing: 0.1 },
    }))
    reg.defineTemplate(makeTemplateDef({
      id: 'b',
      skillAffinity: { grammar: 0.5, vocabulary: 0.1, listening: 0.1, speaking: 0.1, writing: 0.1 },
    }))
    const result = reg.getBySkill('grammar')
    expect(result.length).toBe(2)
  })
})

// ── instantiate — success ──

describe('ExerciseTemplateRegistry — instantiate success', () => {
  it('creates a valid TemplateInstance with required params', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const instance = reg.instantiate('test-template', { prompt: 'What is 2+2?' })
    expect(instance.templateId).toBe('test-template')
    expect(instance.parameters.prompt).toBe('What is 2+2?')
    expect(instance.difficulty).toBe(5)
    expect(Array.isArray(instance.concepts)).toBe(true)
    expect(Array.isArray(instance.alternatives)).toBe(true)
    expect(Array.isArray(instance.distractors)).toBe(true)
  })

  it('generates correct prompt via variable substitution', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const instance = reg.instantiate('test-template', { prompt: 'What is 2+2?', context: 'math' })
    expect(instance.prompt).toBe('Test: What is 2+2? (context: math)')
  })

  it('applies overrides for difficulty, concepts, answer, and distractors', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const answer: AnswerAlternative = { answer: '42', preferred: true }
    const distractors: Distractor[] = [{
      text: '41',
      explanation: 'Off by one',
      targetMisunderstanding: 'Off-by-one error',
    }]
    const instance = reg.instantiate('test-template', { prompt: 'Q' }, {
      difficulty: 8,
      concepts: ['deep-thought'],
      answer,
      distractors,
    })
    expect(instance.difficulty).toBe(8)
    expect(instance.concepts).toEqual(['deep-thought'])
    expect(instance.answer).toEqual(answer)
    expect(instance.distractors).toEqual(distractors)
  })

  it('handles array parameters in prompt', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({
      instructions: [{ language: 'en', text: 'Items: {{items}}' }],
      parameters: [
        { name: 'items', type: 'string[]', required: true, description: 'items' },
      ],
    }))
    const instance = reg.instantiate('test-template', { items: ['a', 'b', 'c'] })
    expect(instance.prompt).toBe('Items: a, b, c')
  })

  it('generates a unique exerciseId when not provided', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const i1 = reg.instantiate('test-template', { prompt: 'Q' })
    const i2 = reg.instantiate('test-template', { prompt: 'Q' })
    expect(i1.exerciseId).not.toBe(i2.exerciseId)
  })
})

// ── instantiate — missing required params ──

describe('ExerciseTemplateRegistry — instantiate errors', () => {
  it('throws when a required parameter is missing', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    expect(() => reg.instantiate('test-template', {}))
      .toThrow('Missing required parameter: "prompt"')
  })

  it('throws when template does not exist', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(() => reg.instantiate('nonexistent', { prompt: 'Q' }))
      .toThrow('Template not found: "nonexistent"')
  })
})

// ── instantiate — defaults ──

describe('ExerciseTemplateRegistry — instantiate defaults', () => {
  it('applies default values for optional parameters', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const instance = reg.instantiate('test-template', { prompt: 'Q' })
    expect(instance.parameters.context).toBe('none')
  })

  it('preserves explicitly provided values over defaults', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const instance = reg.instantiate('test-template', { prompt: 'Q', context: 'custom' })
    expect(instance.parameters.context).toBe('custom')
  })
})

// ── validateInstance ──

describe('ExerciseTemplateRegistry — validateInstance', () => {
  it('returns empty array for a valid instance', () => {
    const reg = new ExerciseTemplateRegistry()
    const errors = reg.validateInstance(makeValidInstance())
    expect(errors).toEqual([])
  })

  it('returns errors for missing templateId', () => {
    const reg = new ExerciseTemplateRegistry()
    const errors = reg.validateInstance(makeValidInstance({ templateId: '' }))
    expect(errors.some(e => e.includes('templateId'))).toBe(true)
  })

  it('returns errors for invalid difficulty', () => {
    const reg = new ExerciseTemplateRegistry()
    const errors = reg.validateInstance(makeValidInstance({ difficulty: 11 }))
    expect(errors.some(e => e.includes('difficulty'))).toBe(true)
  })

  it('returns multiple errors for a severely invalid instance', () => {
    const reg = new ExerciseTemplateRegistry()
    const errors = reg.validateInstance({
      templateId: '',
      exerciseId: '',
      parameters: {},
      difficulty: 0,
      concepts: [],
      prompt: '',
      alternatives: [],
      distractors: [],
    })
    expect(errors.length).toBeGreaterThanOrEqual(2)
  })
})

// ── resolvePrompt ──

describe('ExerciseTemplateRegistry — resolvePrompt', () => {
  it('replaces {{variables}} with parameter values', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef())
    const result = reg.resolvePrompt('test-template', { prompt: 'Hello', context: 'World' })
    expect(result).toBe('Test: Hello (context: World)')
  })

  it('handles array params by joining with comma', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({
      instructions: [{ language: 'en', text: 'Items: {{items}}' }],
      parameters: [
        { name: 'items', type: 'string[]', required: true, description: 'items' },
      ],
    }))
    const result = reg.resolvePrompt('test-template', { items: ['x', 'y', 'z'] })
    expect(result).toBe('Items: x, y, z')
  })

  it('leaves unknown {{variables}} as-is', () => {
    const reg = new ExerciseTemplateRegistry()
    reg.defineTemplate(makeTemplateDef({
      instructions: [{ language: 'en', text: 'Hello {{unknown}}' }],
    }))
    const result = reg.resolvePrompt('test-template', {})
    expect(result).toBe('Hello {{unknown}}')
  })

  it('works with a TemplateDefinition object directly', () => {
    const reg = new ExerciseTemplateRegistry()
    const def = makeTemplateDef()
    reg.defineTemplate(def)
    const result = reg.resolvePrompt(def, { prompt: 'Direct', context: 'custom' })
    expect(result).toBe('Test: Direct (context: custom)')
  })

  it('throws when template is not found', () => {
    const reg = new ExerciseTemplateRegistry()
    expect(() => reg.resolvePrompt('nonexistent', {}))
      .toThrow('Template not found for resolvePrompt')
  })
})

// ── Built-in templates ──

describe('createBuiltinTemplates', () => {
  const registry = createBuiltinTemplates()

  it('creates 8 built-in templates', () => {
    expect(registry.count()).toBe(8)
  })

  it('all built-in templates have valid schemas', () => {
    const templates = registry.listTemplates()
    for (const t of templates) {
      const result = TemplateDefinitionSchema.safeParse(t)
      expect(result.success, `Template "${t.id}" failed schema validation: ${result.error?.issues.map(i => i.message).join(', ')}`).toBe(true)
    }
  })

  it('all built-in templates have English instructions', () => {
    const templates = registry.listTemplates()
    for (const t of templates) {
      const enInstruction = t.instructions.find(i => i.language === 'en')
      expect(enInstruction, `Template "${t.id}" has no English instruction`).toBeDefined()
    }
  })

  it('all built-in templates have valid exercise types', () => {
    const types = registry.listTemplates().map(t => t.exerciseType)
    expect(types).toContain('multiple-choice')
    expect(types).toContain('fill-blank')
    expect(types).toContain('rewrite')
    expect(types).toContain('translate')
    expect(types).toContain('free-answer')
    expect(types).toContain('shadowing')
    expect(types).toContain('monologue')
    expect(types).toContain('writing')
  })

  it('all built-in templates have valid skill affinities', () => {
    const templates = registry.listTemplates()
    for (const t of templates) {
      expect(Object.keys(t.skillAffinity).length).toBe(5)
      for (const skill of Object.keys(t.skillAffinity)) {
        expect(t.skillAffinity[skill]).toBeGreaterThanOrEqual(0)
        expect(t.skillAffinity[skill]).toBeLessThanOrEqual(1)
      }
    }
  })

  it('each built-in template has required parameters', () => {
    const templates = registry.listTemplates()
    for (const t of templates) {
      const requiredParams = t.parameters.filter(p => p.required)
      expect(requiredParams.length, `Template "${t.id}" has no required params`).toBeGreaterThan(0)
    }
  })

  it('specific built-in template IDs exist', () => {
    const ids = registry.listTemplates().map(t => t.id).sort()
    expect(ids).toEqual([
      'fill-blank-context',
      'free-answer-open',
      'mcq-standard',
      'monologue-prompt',
      'rewrite-transformation',
      'shadowing-repeat',
      'translate-sentence',
      'writing-task',
    ])
  })
})

// ── Module singleton ──

describe('ExerciseTemplateRegistry — module singleton', () => {
  beforeEach(() => {
    resetExerciseTemplateRegistry()
  })

  it('initExerciseTemplateRegistry creates a new instance', () => {
    const reg = initExerciseTemplateRegistry()
    expect(reg).toBeInstanceOf(ExerciseTemplateRegistry)
  })

  it('getExerciseTemplateRegistry returns the same instance after init', () => {
    const reg1 = initExerciseTemplateRegistry()
    const reg2 = getExerciseTemplateRegistry()
    expect(reg1).toBe(reg2)
  })

  it('getExerciseTemplateRegistry throws before init', () => {
    expect(() => getExerciseTemplateRegistry()).toThrow('not initialized')
  })

  it('hasExerciseTemplateRegistry returns true after init', () => {
    expect(hasExerciseTemplateRegistry()).toBe(false)
    initExerciseTemplateRegistry()
    expect(hasExerciseTemplateRegistry()).toBe(true)
  })

  it('resetExerciseTemplateRegistry clears the singleton', () => {
    initExerciseTemplateRegistry()
    expect(hasExerciseTemplateRegistry()).toBe(true)
    resetExerciseTemplateRegistry()
    expect(hasExerciseTemplateRegistry()).toBe(false)
  })
})
