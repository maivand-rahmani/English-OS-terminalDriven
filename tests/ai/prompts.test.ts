import { describe, it, expect } from 'vitest'
import {
  buildSpeakingFeedbackPrompt,
  buildWritingFeedbackPrompt,
  buildGrammarExplanationPrompt,
  buildWeeklyReviewPrompt,
} from '../../src/core/ai/prompts.js'

describe('buildSpeakingFeedbackPrompt', () => {
  it('includes the transcript in the prompt', () => {
    const prompt = buildSpeakingFeedbackPrompt('I am a developer.', 'A2', 'Introduce yourself')
    expect(prompt).toContain('I am a developer.')
    expect(prompt).toContain('A2')
    expect(prompt).toContain('Introduce yourself')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildSpeakingFeedbackPrompt('Hello', 'B1', 'Test')
    expect(prompt).toContain('fluency')
    expect(prompt).toContain('grammar')
    expect(prompt).toContain('vocabulary')
    expect(prompt).toContain('clarity')
    expect(prompt).toContain('strongPoint')
    expect(prompt).toContain('corrections')
    expect(prompt).toContain('mistakePatterns')
    expect(prompt).toContain('nextDrill')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildSpeakingFeedbackPrompt('Hello', 'A2', 'Test')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })

  it('handles multi-line transcript', () => {
    const transcript = 'Line one.\nLine two.\nLine three.'
    const prompt = buildSpeakingFeedbackPrompt(transcript, 'B2', 'Describe your day')
    expect(prompt).toContain('Line one.')
    expect(prompt).toContain('Line two.')
    expect(prompt).toContain('Line three.')
  })
})

describe('buildWritingFeedbackPrompt', () => {
  it('includes the text and task in the prompt', () => {
    const prompt = buildWritingFeedbackPrompt('I went to work.', 'B1', 'Write about your day')
    expect(prompt).toContain('I went to work.')
    expect(prompt).toContain('B1')
    expect(prompt).toContain('Write about your day')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildWritingFeedbackPrompt('Hello', 'A2', 'Test')
    expect(prompt).toContain('correctedVersion')
    expect(prompt).toContain('mainIssues')
    expect(prompt).toContain('vocabularyUpgrades')
    expect(prompt).toContain('cefrEstimate')
    expect(prompt).toContain('nextTask')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildWritingFeedbackPrompt('Hello', 'A2', 'Test')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildGrammarExplanationPrompt', () => {
  it('includes the topic and level', () => {
    const prompt = buildGrammarExplanationPrompt('Present Simple', 'A2')
    expect(prompt).toContain('Present Simple')
    expect(prompt).toContain('A2')
  })

  it('asks for plain text response', () => {
    const prompt = buildGrammarExplanationPrompt('Past Simple', 'B1')
    expect(prompt).toContain('plain text')
  })

  it('requests russian hints', () => {
    const prompt = buildGrammarExplanationPrompt('Present Perfect', 'A2')
    expect(prompt).toContain('russian hints')
  })
})

describe('buildWeeklyReviewPrompt', () => {
  it('includes mistakes in the prompt', () => {
    const prompt = buildWeeklyReviewPrompt({
      mistakes: [
        { original: 'I have done yesterday', correction: 'I did yesterday', patternTags: ['past-tense'] },
      ],
      scores: { grammar: 65, vocabulary: 70, speaking: 50, writing: 55, listening: 60 },
      outputDays: 4,
      weekMistakeCount: 3,
    })
    expect(prompt).toContain('I have done yesterday')
    expect(prompt).toContain('I did yesterday')
    expect(prompt).toContain('past-tense')
    expect(prompt).toContain('grammar: 65')
    expect(prompt).toContain('Output days this week: 4/7')
    expect(prompt).toContain('Total mistakes this week: 3')
  })

  it('handles empty mistakes array', () => {
    const prompt = buildWeeklyReviewPrompt({
      mistakes: [],
      scores: { grammar: 70, vocabulary: 75, speaking: 65, writing: 60, listening: 70 },
      outputDays: 5,
      weekMistakeCount: 0,
    })
    expect(prompt).toContain('No recorded mistakes')
    expect(prompt).toContain('valid JSON')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildWeeklyReviewPrompt({
      mistakes: [],
      scores: { grammar: 70, vocabulary: 75, speaking: 65, writing: 60, listening: 70 },
      outputDays: 3,
      weekMistakeCount: 2,
    })
    expect(prompt).toContain('overallProgress')
    expect(prompt).toContain('strengths')
    expect(prompt).toContain('areasToImprove')
    expect(prompt).toContain('nextWeekRecommendation')
    expect(prompt).toContain('encouragement')
  })
})
