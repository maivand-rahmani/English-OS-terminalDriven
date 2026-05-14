import { beforeEach, describe, expect, it } from 'vitest'
import {
  CompetencyRegistry,
  CompetencySchema,
  initCompetencyRegistry,
  resetCompetencyRegistry,
  hasCompetencyRegistry,
} from '../../src/core/content/competencyRegistry.js'

describe('CompetencySchema', () => {
  it('parses a valid competency', () => {
    const result = CompetencySchema.safeParse({
      id: 'b1-express-opinions',
      name: 'Express Opinions',
      description: 'State and support personal opinions.',
      level: 'B1',
      track: 'speaking',
      prerequisites: [],
      supportingConcepts: ['b1-opinion-expressions'],
      cognitiveOperations: ['evaluation'],
      contextDomains: ['work'],
    })

    expect(result.success).toBe(true)
  })
})

describe('CompetencyRegistry', () => {
  beforeEach(() => {
    resetCompetencyRegistry()
  })

  it('supports CRUD and level lookup', () => {
    const reg = new CompetencyRegistry()
    reg.add({
      id: 'a2-basic-speaking',
      name: 'Basic Speaking',
      description: 'Speak simply.',
      level: 'A2',
      track: 'speaking',
      prerequisites: [],
      supportingConcepts: ['a2-greetings'],
      cognitiveOperations: ['clarification'],
      contextDomains: ['daily-life'],
    })

    expect(reg.has('a2-basic-speaking')).toBe(true)
    expect(reg.getByLevel('A2')).toHaveLength(1)
    expect(reg.getByTrack('speaking')).toHaveLength(1)
  })

  it('validates missing prerequisites', () => {
    const reg = new CompetencyRegistry()
    reg.add({
      id: 'b1-advanced-speaking',
      name: 'Advanced Speaking',
      description: 'Speak with more range.',
      level: 'B1',
      track: 'speaking',
      prerequisites: ['missing'],
      supportingConcepts: [],
      cognitiveOperations: ['persuasion'],
      contextDomains: ['meetings'],
    })

    const issues = reg.validate()
    expect(issues.some(issue => issue.message.includes('missing prerequisite'))).toBe(true)
  })

  it('initCompetencyRegistry seeds canonical competency data', () => {
    expect(hasCompetencyRegistry()).toBe(false)
    const reg = initCompetencyRegistry()
    expect(hasCompetencyRegistry()).toBe(true)
    expect(reg.has('a2-exchange-personal-information')).toBe(true)
    expect(reg.has('c2-produce-publishable-polished-output')).toBe(true)
    expect(reg.getAll().length).toBeGreaterThanOrEqual(20)
  })
})
