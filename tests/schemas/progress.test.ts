import { describe, it, expect } from 'vitest'
import { ScoreEventSchema, StudySessionSchema, MistakeSchema, ProgressSchema } from '../../src/core/schemas/progress.js'

const validScoreEvent = {
  id: 'evt_001',
  date: '2024-02-10T14:30:00.000Z',
  skill: 'grammar',
  delta: 5,
  reason: 'Lesson completed',
  source: 'lesson',
}

const validStudySession = {
  id: 'ses_001',
  date: '2024-02-10T14:00:00.000Z',
  durationMinutes: 45,
  tracks: ['grammar', 'vocabulary'],
  lessonIds: ['lesson_001', 'lesson_002'],
  createdAt: '2024-02-10T14:45:00.000Z',
}

const validMistake = {
  id: 'mist_001',
  date: '2024-02-10T15:00:00.000Z',
  track: 'grammar',
  level: 'B1',
  original: 'He go to school',
  correction: 'He goes to school',
  explanation: 'Third person singular needs -s',
  severity: 'medium',
}

describe('ScoreEventSchema', () => {
  it('accepts a valid score event', () => {
    const event = ScoreEventSchema.parse(validScoreEvent)
    expect(event.id).toBe('evt_001')
    expect(event.skill).toBe('grammar')
    expect(event.delta).toBe(5)
    expect(event.reason).toBe('Lesson completed')
    expect(event.source).toBe('lesson')
  })

  it('accepts a valid score event with negative delta', () => {
    const event = ScoreEventSchema.parse({ ...validScoreEvent, delta: -3 })
    expect(event.delta).toBe(-3)
  })

  it('rejects missing id', () => {
    const { id: _id, ...rest } = validScoreEvent
    expect(() => ScoreEventSchema.parse(rest)).toThrow()
  })

  it('rejects invalid skill track', () => {
    expect(() => ScoreEventSchema.parse({ ...validScoreEvent, skill: 'reading' })).toThrow()
  })

  it('rejects invalid source', () => {
    expect(() => ScoreEventSchema.parse({ ...validScoreEvent, source: 'quiz' })).toThrow()
    expect(() => ScoreEventSchema.parse({ ...validScoreEvent, source: '' })).toThrow()
  })

  it('rejects invalid date format', () => {
    expect(() => ScoreEventSchema.parse({ ...validScoreEvent, date: 'yesterday' })).toThrow()
  })
})

describe('StudySessionSchema', () => {
  it('accepts a valid study session', () => {
    const session = StudySessionSchema.parse(validStudySession)
    expect(session.id).toBe('ses_001')
    expect(session.durationMinutes).toBe(45)
    expect(session.tracks).toEqual(['grammar', 'vocabulary'])
  })

  it('applies defaults for optional fields', () => {
    const session = StudySessionSchema.parse(validStudySession)
    expect(session.speakingMinutes).toBe(0)
    expect(session.writingWords).toBe(0)
    expect(session.mistakesCount).toBe(0)
    expect(session.outputDone).toBe(false)
  })

  it('accepts session with notes', () => {
    const session = StudySessionSchema.parse({
      ...validStudySession,
      notes: 'Focused on present simple',
    })
    expect(session.notes).toBe('Focused on present simple')
  })

  it('rejects missing id', () => {
    const { id: _id, ...rest } = validStudySession
    expect(() => StudySessionSchema.parse(rest)).toThrow()
  })

  it('rejects non-positive durationMinutes', () => {
    expect(() => StudySessionSchema.parse({ ...validStudySession, durationMinutes: 0 })).toThrow()
    expect(() => StudySessionSchema.parse({ ...validStudySession, durationMinutes: -10 })).toThrow()
  })

  it('rejects non-integer durationMinutes', () => {
    expect(() => StudySessionSchema.parse({ ...validStudySession, durationMinutes: 30.5 })).toThrow()
  })

  it('rejects invalid track in tracks array', () => {
    expect(() =>
      StudySessionSchema.parse({
        ...validStudySession,
        tracks: ['grammar', 'reading'],
      })
    ).toThrow()
  })
})

describe('MistakeSchema', () => {
  it('accepts a valid mistake', () => {
    const mistake = MistakeSchema.parse(validMistake)
    expect(mistake.id).toBe('mist_001')
    expect(mistake.track).toBe('grammar')
    expect(mistake.level).toBe('B1')
    expect(mistake.severity).toBe('medium')
  })

  it('applies defaults for patternTags and resolved', () => {
    const mistake = MistakeSchema.parse(validMistake)
    expect(mistake.patternTags).toEqual([])
    expect(mistake.resolved).toBe(false)
  })

  it('accepts mistake with optional topicId', () => {
    const mistake = MistakeSchema.parse({ ...validMistake, topicId: 'topic_verb_tenses' })
    expect(mistake.topicId).toBe('topic_verb_tenses')
  })

  it('accepts all severity values', () => {
    expect(MistakeSchema.parse({ ...validMistake, severity: 'low' }).severity).toBe('low')
    expect(MistakeSchema.parse({ ...validMistake, severity: 'medium' }).severity).toBe('medium')
    expect(MistakeSchema.parse({ ...validMistake, severity: 'high' }).severity).toBe('high')
  })

  it('rejects invalid severity', () => {
    expect(() => MistakeSchema.parse({ ...validMistake, severity: 'critical' })).toThrow()
    expect(() => MistakeSchema.parse({ ...validMistake, severity: '' })).toThrow()
  })

  it('rejects invalid CEFR level', () => {
    expect(() => MistakeSchema.parse({ ...validMistake, level: 'A1' })).toThrow()
  })

  it('rejects invalid track', () => {
    expect(() => MistakeSchema.parse({ ...validMistake, track: 'reading' })).toThrow()
  })
})

describe('ProgressSchema', () => {
  it('accepts a fully specified progress object', () => {
    const progress = ProgressSchema.parse({
      skillScores: {
        grammar: 80,
        vocabulary: 70,
        listening: 50,
        speaking: 45,
        writing: 55,
      },
      completedTopics: ['present-simple', 'past-tense'],
      scoreEvents: [validScoreEvent],
    })
    expect(progress.skillScores.grammar).toBe(80)
    expect(progress.completedTopics).toEqual(['present-simple', 'past-tense'])
    expect(progress.scoreEvents).toHaveLength(1)
  })

  it('applies defaults for empty object', () => {
    const progress = ProgressSchema.parse({})
    expect(progress.skillScores.grammar).toBe(10)
    expect(progress.skillScores.vocabulary).toBe(10)
    expect(progress.skillScores.listening).toBe(5)
    expect(progress.skillScores.speaking).toBe(5)
    expect(progress.skillScores.writing).toBe(5)
    expect(progress.completedTopics).toEqual([])
    expect(progress.scoreEvents).toEqual([])
  })

  it('rejects negative skillScores', () => {
    expect(() =>
      ProgressSchema.parse({
        skillScores: {
          grammar: 80,
          vocabulary: 70,
          listening: 50,
          speaking: 45,
          writing: -5,
        },
      })
    ).toThrow()
  })

  it('rejects skillScores above 100', () => {
    expect(() =>
      ProgressSchema.parse({
        skillScores: {
          grammar: 80,
          vocabulary: 70,
          listening: 50,
          speaking: 45,
          writing: 150,
        },
      })
    ).toThrow()
  })

  it('rejects invalid track key in skillScores', () => {
    expect(() =>
      ProgressSchema.parse({
        skillScores: {
          grammar: 80,
          vocabulary: 70,
          listening: 50,
          speaking: 45,
          writing: 50,
          reading: 30,
        },
      })
    ).toThrow()
  })

  it('rejects invalid score event in scoreEvents array', () => {
    expect(() =>
      ProgressSchema.parse({
        scoreEvents: [{ invalid: 'data' }],
      })
    ).toThrow()
  })
})
