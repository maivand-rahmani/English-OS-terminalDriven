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
