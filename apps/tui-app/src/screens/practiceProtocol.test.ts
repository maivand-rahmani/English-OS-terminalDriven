import { describe, expect, it } from 'vitest'
import {
  consumeProtocolBuffer,
  parseExerciseBlock,
  parseResultBlock,
  parseSessionHeader,
  parseSummaryBlock,
} from './practiceProtocol.js'

describe('practiceProtocol', () => {
  it('parses a session header event', () => {
    const line = '@@ENG:PRACTICE:HEADER {"track":"grammar","mode":"fill_blank","count":5}'
    expect(parseSessionHeader(line)).toEqual({
      track: 'grammar',
      mode: 'fill_blank',
      count: 5,
    })
  })

  it('parses an exercise event with self-check metadata', () => {
    const line = '@@ENG:PRACTICE:EXERCISE {"number":1,"total":5,"type":"rewrite","lessonId":"lesson-1","lessonTitle":"Present Simple","prompt":"Rewrite it.","options":[],"inputMode":"self-check","evaluationMode":"self-check","practiceMode":"rewrite","sampleAnswer":"A clearer sentence.","selfCheckPrompt":"Compare and decide."}'
    expect(parseExerciseBlock(line)).toEqual({
      number: 1,
      total: 5,
      type: 'rewrite',
      lessonId: 'lesson-1',
      lessonTitle: 'Present Simple',
      prompt: 'Rewrite it.',
      options: [],
      inputMode: 'self-check',
      evaluationMode: 'self-check',
      practiceMode: 'rewrite',
      sampleAnswer: 'A clearer sentence.',
      selfCheckPrompt: 'Compare and decide.',
    })
  })

  it('parses result and next exercise when they share a buffer', () => {
    const combined = [
      '@@ENG:PRACTICE:RESULT {"correct":false,"evaluationMode":"auto","expected":"goes","explanation":"Use third person singular.","delta":-1}',
      '@@ENG:PRACTICE:EXERCISE {"number":2,"total":5,"type":"fill-blank","lessonId":"lesson-1","lessonTitle":"Present Simple","prompt":"They ___ football.","options":[],"inputMode":"text","evaluationMode":"auto","practiceMode":"fill_blank","expectedAnswers":["play"]}',
      '',
    ].join('\n')

    const { events, rest } = consumeProtocolBuffer(combined)
    expect(rest).toBe('')
    expect(events).toHaveLength(2)
    expect(events[0].type).toBe('RESULT')
    expect(events[1].type).toBe('EXERCISE')
  })

  it('keeps an incomplete chunk in rest', () => {
    const partial = '@@ENG:PRACTICE:RESULT {"correct":true'
    const { events, rest } = consumeProtocolBuffer(partial)
    expect(events).toEqual([])
    expect(rest).toBe(partial)
  })

  it('parses a summary event', () => {
    const line = '@@ENG:PRACTICE:SUMMARY {"correct":4,"total":5,"percent":80,"timeMinutes":1,"timeSeconds":20,"mistakes":2,"score":44,"track":"grammar","mode":"fill_blank"}'
    expect(parseSummaryBlock(line)).toEqual({
      correct: 4,
      total: 5,
      percent: 80,
      timeMinutes: 1,
      timeSeconds: 20,
      mistakes: 2,
      score: 44,
      track: 'grammar',
      mode: 'fill_blank',
    })
  })

  it('parses a result event', () => {
    const line = '@@ENG:PRACTICE:RESULT {"correct":true,"evaluationMode":"auto","expected":"play","delta":2}'
    expect(parseResultBlock(line)).toEqual({
      correct: true,
      evaluationMode: 'auto',
      expected: 'play',
      delta: 2,
    })
  })
})
