import { describe, it, expect } from 'vitest'
import {
  buildSpeakingFeedbackPrompt,
  buildWritingFeedbackPrompt,
  buildGrammarExplanationPrompt,
  buildWeeklyReviewPrompt,
  buildMCQDistractorPrompt,
  buildExampleGenerationPrompt,
  buildParaphrasePrompt,
  buildPracticeVariantPrompt,
  buildReviewExercisePrompt,
  buildRewriteEvaluationPrompt,
  buildTranslationEvaluationPrompt,
  buildGrammarScorePrompt,
  buildSemanticSimilarityPrompt,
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

describe('buildMCQDistractorPrompt', () => {
  it('includes the question in the prompt', () => {
    const prompt = buildMCQDistractorPrompt('What is the past tense of "go"?', 'went', 'past-tense', 'A2', 3)
    expect(prompt).toContain('What is the past tense of "go"?')
  })

  it('includes the correct answer', () => {
    const prompt = buildMCQDistractorPrompt('What is the past tense of "go"?', 'went', 'past-tense', 'A2', 3)
    expect(prompt).toContain('went')
  })

  it('includes the level and count', () => {
    const prompt = buildMCQDistractorPrompt('Test', 'answer', 'concept-1', 'B1', 4)
    expect(prompt).toContain('B1')
    expect(prompt).toContain('4')
  })

  it('includes JSON field instructions for distractors', () => {
    const prompt = buildMCQDistractorPrompt('Test', 'answer', 'concept-1', 'A2', 3)
    expect(prompt).toContain('question')
    expect(prompt).toContain('correctAnswer')
    expect(prompt).toContain('distractors')
    expect(prompt).toContain('conceptId')
    expect(prompt).toContain('difficulty')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildMCQDistractorPrompt('Test', 'answer', 'concept-1', 'A2', 3)
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildExampleGenerationPrompt', () => {
  it('includes the conceptId in the prompt', () => {
    const prompt = buildExampleGenerationPrompt('present-perfect', 'Present Perfect', 'B1', 3)
    expect(prompt).toContain('present-perfect')
  })

  it('includes the concept name', () => {
    const prompt = buildExampleGenerationPrompt('present-perfect', 'Present Perfect', 'B1', 3)
    expect(prompt).toContain('Present Perfect')
  })

  it('includes the level and count', () => {
    const prompt = buildExampleGenerationPrompt('past-simple', 'Past Simple', 'A2', 5)
    expect(prompt).toContain('A2')
    expect(prompt).toContain('5')
  })

  it('includes JSON field instructions for examples', () => {
    const prompt = buildExampleGenerationPrompt('future-will', 'Future with Will', 'B1', 2)
    expect(prompt).toContain('conceptId')
    expect(prompt).toContain('examples')
    expect(prompt).toContain('sentence')
    expect(prompt).toContain('explanation')
    expect(prompt).toContain('difficulty')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildExampleGenerationPrompt('conditionals', 'Conditionals', 'B2', 3)
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildParaphrasePrompt', () => {
  it('includes the original sentence in the prompt', () => {
    const prompt = buildParaphrasePrompt('I am very tired today.', 'B1', 2)
    expect(prompt).toContain('I am very tired today.')
  })

  it('includes the level and count', () => {
    const prompt = buildParaphrasePrompt('She runs fast.', 'A2', 3)
    expect(prompt).toContain('A2')
    expect(prompt).toContain('3')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildParaphrasePrompt('He is a good teacher.', 'B2', 2)
    expect(prompt).toContain('original')
    expect(prompt).toContain('paraphrases')
    expect(prompt).toContain('text')
    expect(prompt).toContain('styleNotes')
    expect(prompt).toContain('difficulty')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildParaphrasePrompt('I like coffee.', 'A2', 1)
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })

  it('handles multi-line original sentence', () => {
    const multiLine = 'First sentence.\nSecond sentence.\nThird sentence.'
    const prompt = buildParaphrasePrompt(multiLine, 'B1', 2)
    expect(prompt).toContain('First sentence.')
    expect(prompt).toContain('Second sentence.')
    expect(prompt).toContain('Third sentence.')
  })
})

describe('buildPracticeVariantPrompt', () => {
  it('includes the exercise type in the prompt', () => {
    const prompt = buildPracticeVariantPrompt('fill-blank', 'Complete the sentence', 'articles', 'A2', 2)
    expect(prompt).toContain('fill-blank')
  })

  it('includes the original prompt', () => {
    const prompt = buildPracticeVariantPrompt('grammar-drill', 'Choose the correct form', 'verb-tenses', 'B1', 3)
    expect(prompt).toContain('Choose the correct form')
  })

  it('includes concept and level', () => {
    const prompt = buildPracticeVariantPrompt('rewrite', 'Rewrite the sentence', 'passive-voice', 'B2', 2)
    expect(prompt).toContain('passive-voice')
    expect(prompt).toContain('B2')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildPracticeVariantPrompt('comprehension', 'Read and answer', 'reading', 'B1', 2)
    expect(prompt).toContain('originalExerciseId')
    expect(prompt).toContain('type')
    expect(prompt).toContain('variants')
    expect(prompt).toContain('prompt')
    expect(prompt).toContain('answers')
    expect(prompt).toContain('difficulty')
    expect(prompt).toContain('hints')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildPracticeVariantPrompt('transformation', 'Change the sentence', 'reported-speech', 'B2', 2)
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildReviewExercisePrompt', () => {
  it('includes the conceptIds in the prompt', () => {
    const prompt = buildReviewExercisePrompt(['past-tense', 'present-perfect'], 'Confusing past and present perfect', 'B1')
    expect(prompt).toContain('past-tense')
    expect(prompt).toContain('present-perfect')
  })

  it('includes the mistake description', () => {
    const prompt = buildReviewExercisePrompt(['articles'], 'Omitting articles before nouns', 'A2')
    expect(prompt).toContain('Omitting articles before nouns')
  })

  it('includes the level', () => {
    const prompt = buildReviewExercisePrompt(['conditionals'], 'Mixing zero and first conditional', 'B1')
    expect(prompt).toContain('B1')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildReviewExercisePrompt(['prepositions'], 'Wrong prepositions of place', 'A2')
    expect(prompt).toContain('conceptIds')
    expect(prompt).toContain('exercise')
    expect(prompt).toContain('type')
    expect(prompt).toContain('prompt')
    expect(prompt).toContain('answers')
    expect(prompt).toContain('explanation')
    expect(prompt).toContain('sourceMistakes')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildReviewExercisePrompt(['word-order'], 'Incorrect word order in questions', 'A2')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildRewriteEvaluationPrompt', () => {
  it('includes the original sentence in the prompt', () => {
    const prompt = buildRewriteEvaluationPrompt('I have been waiting for an hour.', 'I waited for an hour.', 'B1')
    expect(prompt).toContain('I have been waiting for an hour.')
  })

  it('includes the learner rewrite in the prompt', () => {
    const prompt = buildRewriteEvaluationPrompt('She goes to school by bus.', 'She takes the bus to school.', 'A2')
    expect(prompt).toContain('She takes the bus to school.')
  })

  it('includes the learner level in the prompt', () => {
    const prompt = buildRewriteEvaluationPrompt('Test', 'Test rewrite', 'C1')
    expect(prompt).toContain('C1')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildRewriteEvaluationPrompt('Original', 'Rewrite', 'B2')
    expect(prompt).toContain('original')
    expect(prompt).toContain('rewrite')
    expect(prompt).toContain('isEquivalent')
    expect(prompt).toContain('confidence')
    expect(prompt).toContain('differences')
    expect(prompt).toContain('equivalenceScore')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildRewriteEvaluationPrompt('Test', 'Test', 'A2')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildTranslationEvaluationPrompt', () => {
  it('includes the source text in the prompt', () => {
    const prompt = buildTranslationEvaluationPrompt('Hello, how are you?', 'Hola, ¿cómo estás?', 'English', 'Spanish', 'A2')
    expect(prompt).toContain('Hello, how are you?')
  })

  it('includes the translation in the prompt', () => {
    const prompt = buildTranslationEvaluationPrompt('Good morning', 'Buenos días', 'English', 'Spanish', 'A2')
    expect(prompt).toContain('Buenos días')
  })

  it('includes the source and target languages', () => {
    const prompt = buildTranslationEvaluationPrompt('Hello', 'Bonjour', 'English', 'French', 'B1')
    expect(prompt).toContain('English')
    expect(prompt).toContain('French')
  })

  it('includes the learner level', () => {
    const prompt = buildTranslationEvaluationPrompt('Test', 'Test', 'English', 'Spanish', 'C1')
    expect(prompt).toContain('C1')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildTranslationEvaluationPrompt('Hi', 'Salut', 'English', 'French', 'B1')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})

describe('buildGrammarScorePrompt', () => {
  it('includes the sentence in the prompt', () => {
    const prompt = buildGrammarScorePrompt('He go to school every day.', 'A2')
    expect(prompt).toContain('He go to school every day.')
  })

  it('includes the learner level in the prompt', () => {
    const prompt = buildGrammarScorePrompt('She runs quickly.', 'B2')
    expect(prompt).toContain('B2')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildGrammarScorePrompt('They was happy.', 'A2')
    expect(prompt).toContain('originalSentence')
    expect(prompt).toContain('score')
    expect(prompt).toContain('errors')
    expect(prompt).toContain('overallFeedback')
    expect(prompt).toContain('grammarScore')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildGrammarScorePrompt('Test.', 'B1')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })

  it('handles special characters in the sentence', () => {
    const sentence = "It's a dog's life — don't you agree? 100% yes!"
    const prompt = buildGrammarScorePrompt(sentence, 'C1')
    expect(prompt).toContain("It's a dog's life — don't you agree? 100% yes!")
  })
})

describe('buildSemanticSimilarityPrompt', () => {
  it('includes textA in the prompt', () => {
    const prompt = buildSemanticSimilarityPrompt('The cat sat on the mat.', 'A cat was sitting on the rug.')
    expect(prompt).toContain('The cat sat on the mat.')
  })

  it('includes textB in the prompt', () => {
    const prompt = buildSemanticSimilarityPrompt('The cat sat on the mat.', 'A cat was sitting on the rug.')
    expect(prompt).toContain('A cat was sitting on the rug.')
  })

  it('includes JSON field instructions', () => {
    const prompt = buildSemanticSimilarityPrompt('Text A', 'Text B')
    expect(prompt).toContain('textA')
    expect(prompt).toContain('textB')
    expect(prompt).toContain('similarityScore')
    expect(prompt).toContain('confidence')
    expect(prompt).toContain('keyDifferences')
  })

  it('asks for valid JSON only', () => {
    const prompt = buildSemanticSimilarityPrompt('A', 'B')
    expect(prompt).toContain('valid JSON')
    expect(prompt).toContain('No markdown')
  })
})
