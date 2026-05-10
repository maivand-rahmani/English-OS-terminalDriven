export function buildSpeakingFeedbackPrompt(transcript: string, level: string, promptDescription: string): string {
  return `You are an English teacher providing feedback on a speaking transcript.

Original prompt: "${promptDescription}"

Learner's level: ${level}

Learner's transcript:
${transcript}

Provide speaking feedback as valid JSON with these fields:
- fluency (number 0-100)
- grammar (number 0-100)
- vocabulary (number 0-100)
- clarity (number 0-100)
- strongPoint (string - one encouraging specific observation)
- corrections (array of {original, corrected, explanation})
- mistakePatterns (array of strings)
- nextDrill (string - one specific next practice task)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildWritingFeedbackPrompt(text: string, level: string, task: string): string {
  return `You are an English teacher providing writing correction.

Writing task: "${task}"

Learner's level: ${level}

Learner's text:
${text}

Provide writing feedback as valid JSON with these fields:
- correctedVersion (string - the full corrected text)
- mainIssues (array of strings)
- vocabularyUpgrades (array of strings like "word/phrase -> better word/phrase")
- cefrEstimate (string - estimated CEFR level)
- nextTask (string - one specific next writing task)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildWeeklyReviewPrompt(params: {
  mistakes: Array<{ original: string; correction: string; patternTags: string[] }>
  scores: Record<string, number>
  outputDays: number
  weekMistakeCount: number
}): string {
  const mistakesSummary = params.mistakes.length > 0
    ? params.mistakes.map((m) => `- "${m.original}" → "${m.correction}" (tags: ${m.patternTags.join(', ')})`).join('\n')
    : 'No recorded mistakes this week.'

  const scoresSummary = Object.entries(params.scores)
    .map(([skill, score]) => `${skill}: ${score}`)
    .join('\n')

  return `You are an English teacher reviewing a learner's week.

Learner's current skill scores:
${scoresSummary}

Mistakes this week:
${mistakesSummary}

Output days this week: ${params.outputDays}/${7}
Total mistakes this week: ${params.weekMistakeCount}

Provide a weekly review as valid JSON with these fields:
- overallProgress (string - one sentence on overall trajectory)
- strengths (array of strings - top 2-3 strengths)
- areasToImprove (array of strings - top 2-3 areas with specific patterns)
- nextWeekRecommendation (string - one specific focus for next week)
- encouragement (string - one encouraging sentence)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildGrammarExplanationPrompt(topic: string, level: string): string {
  return `You are an English teacher. Explain the grammar topic "${topic}" to a ${level} level learner.

- Use simple English
- Include russian hints in parentheses where helpful
- Include 3 clear examples
- Keep it concise

Respond in plain text (not JSON).`
}

export function buildRewriteEvaluationPrompt(
  original: string,
  rewrite: string,
  level: string,
): string {
  return `You are an English teacher evaluating whether a learner's rewrite of a sentence preserves the original meaning.

Original sentence: "${original}"

Learner's rewrite: "${rewrite}"

Learner's level: ${level}

Evaluate the rewrite for semantic equivalence. Provide valid JSON with these fields:
- original (string - the original sentence)
- rewrite (string - the learner's rewrite)
- isEquivalent (boolean - whether the meaning is preserved)
- confidence (number 0-1 - how confident you are in your evaluation)
- differences (array of strings - any meaning differences you found)
- equivalenceScore (number 0-1 - how semantically similar the two sentences are)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildTranslationEvaluationPrompt(
  sourceText: string,
  translation: string,
  sourceLang: string,
  targetLang: string,
  level: string,
): string {
  return `You are an English teacher evaluating a learner's translation.

Source text (${sourceLang}): "${sourceText}"

Learner's translation (${targetLang}): "${translation}"

Learner's level: ${level}

Evaluate the translation for accuracy and meaning preservation. Provide valid JSON with these fields:
- sourceText (string - the original source text)
- translation (string - the learner's translation)
- isEquivalent (boolean - whether the core meaning is preserved)
- confidence (number 0-1 - how confident you are in your evaluation)
- meaningPreserved (boolean - whether the exact meaning is preserved without additions/omissions)
- grammarIssues (array of strings - any grammatical issues in the translation)
- accuracyScore (number 0-1 - overall accuracy score)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildGrammarScorePrompt(
  sentence: string,
  level: string,
): string {
  return `You are an English teacher providing grammar-specific feedback on a learner's sentence.

Learner's sentence: "${sentence}"

Learner's level: ${level}

Evaluate the grammar of this sentence. Provide valid JSON with these fields:
- originalSentence (string - the learner's original sentence)
- score (number 0-100 - overall grammar quality score)
- errors (array of objects with: location, type, explanation, correction)
- overallFeedback (string - one sentence of overall feedback)
- grammarScore (number 0-100 - specific grammar sub-score)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildSemanticSimilarityPrompt(
  textA: string,
  textB: string,
): string {
  return `You are an English teacher comparing two pieces of text for semantic similarity.

Text A: "${textA}"

Text B: "${textB}"

Compare these two texts and determine how semantically similar they are. Provide valid JSON with these fields:
- textA (string - the first text)
- textB (string - the second text)
- similarityScore (number 0-1 - how semantically similar the texts are)
- confidence (number 0-1 - how confident you are in your assessment)
- keyDifferences (array of strings - key semantic differences between the texts)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildMCQDistractorPrompt(
  question: string,
  correctAnswer: string,
  conceptId: string,
  level: string,
  count: number,
): string {
  return `You are an English teacher creating multiple-choice distractors for a language exercise.

Question: "${question}"
Correct answer: "${correctAnswer}"
Concept: ${conceptId}
Learner's level: ${level}
Number of distractors needed: ${count}

Create plausible distractors that test genuine understanding. Each distractor should be:
- A believable wrong answer that a ${level} learner might choose
- Based on common misconceptions for this concept
- Grammatically well-formed (not obviously wrong)

Provide valid JSON with these fields:
- question (string - the original question)
- correctAnswer (string - the correct answer)
- distractors (array of strings - ${count} plausible wrong answers)
- conceptId (string - the concept being tested)
- difficulty (number 1-10 - difficulty level of this question)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildExampleGenerationPrompt(
  conceptId: string,
  conceptName: string,
  level: string,
  count: number,
): string {
  return `You are an English teacher generating examples for a language concept.

Concept: ${conceptId}
Concept name: ${conceptName}
Learner's level: ${level}
Number of examples needed: ${count}

Generate ${count} clear, practical examples that illustrate this concept for a ${level} learner.

Provide valid JSON with these fields:
- conceptId (string - the concept being exemplified)
- examples (array of objects with:
    sentence: string (an example sentence using the concept)
    translation: string (optional - russian translation in parentheses)
    explanation: string (brief explanation of why this example works)
    difficulty: number 1-10)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildParaphrasePrompt(
  original: string,
  level: string,
  count: number,
): string {
  return `You are an English teacher helping a learner expand their expressive range by providing paraphrases.

Original sentence: "${original}"
Learner's level: ${level}
Number of paraphrases needed: ${count}

Generate ${count} alternative ways to express the same meaning, suitable for a ${level} learner.
Each paraphrase should use different vocabulary or grammatical structures.

Provide valid JSON with these fields:
- original (string - the original sentence)
- paraphrases (array of objects with:
    text: string (an alternative phrasing)
    styleNotes: string (notes on register or stylistic differences)
    difficulty: number 1-10)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildPracticeVariantPrompt(
  originalExerciseType: string,
  originalPrompt: string,
  conceptId: string,
  level: string,
  count: number,
): string {
  return `You are an English teacher creating additional practice exercises from a template.

Original exercise type: ${originalExerciseType}
Original prompt: "${originalPrompt}"
Concept: ${conceptId}
Learner's level: ${level}
Number of variants needed: ${count}

Create ${count} new practice exercise variants that test the same concept but with different content.
Maintain the same exercise TYPE but vary the specific prompt and answers.

Provide valid JSON with these fields:
- originalExerciseId (string - set to "${conceptId}-variant")
- type (string - the exercise type from: grammar-drill, transformation, fill-blank, rewrite, comprehension)
- variants (array of objects with:
    prompt: string (the variant exercise prompt)
    answers: array of strings (correct answer(s))
    difficulty: number 1-10
    hints: array of strings (helpful hints))

Respond ONLY with valid JSON. No markdown, no code blocks.`
}

export function buildReviewExercisePrompt(
  conceptIds: string[],
  mistakesDescription: string,
  level: string,
): string {
  return `You are an English teacher creating a review exercise based on the learner's weak areas.

Concepts to review: ${conceptIds.join(', ')}
Learner's level: ${level}
Mistake patterns: ${mistakesDescription}

Create a single review exercise that targets these weak areas.

Provide valid JSON with these fields:
- conceptIds (array of strings - the concepts being reviewed)
- exercise (object with:
    type: string (one of: multiple-choice, fill-blank, rewrite, matching)
    prompt: string (the exercise prompt)
    answers: array of strings (correct answers with at least one)
    explanation: string (explanation of the correct answer))
- sourceMistakes (array of strings - the mistake patterns addressed)

Respond ONLY with valid JSON. No markdown, no code blocks.`
}
