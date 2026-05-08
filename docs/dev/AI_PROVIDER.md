# AI Provider Setup

This document explains how English OS integrates with AI providers for speaking feedback, writing corrections, and weekly reviews. The AI integration is optional. The app works fully without it.

> **V2.0 Update**: V2.0 expands AI capabilities to include semantic validation of open-ended exercises,
> AI-generated exercise content (distractors, examples, variants), and adaptive difficulty calibration.
> All V1.0 AI features remain in place. V2.0 additions are gated behind feature flags.

## Provider Architecture

English OS uses the Vercel AI SDK with an OpenAI-compatible provider. This approach:

- Works with any OpenAI-compatible API endpoint
- Provides type-safe responses
- Supports streaming and structured output
- Keeps provider logic centralized

### Package Dependencies

```json
{
  "dependencies": {
    "ai": "^6.0.175",
    "@ai-sdk/openai-compatible": "^2.0.46"
  }
}
```

## Provider Configuration

### Environment Variables

Configure the AI provider using environment variables:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ENGLISH_OS_API_KEY` | Yes (for AI) | - | Your API key |
| `ENGLISH_OS_AI_BASE_URL` | No | `https://opencode.ai/zen/go/v1` | Base API URL |
| `ENGLISH_OS_AI_MODEL` | No | `deepseek-v4-flash` | Model identifier |

### Setup Instructions

1. Obtain an API key from your provider
2. Add to your shell profile:

```bash
# ~/.bashrc, ~/.zshrc, or similar
export ENGLISH_OS_API_KEY="your-api-key-here"
```

3. Reload your shell or run:

```bash
source ~/.bashrc  # or ~/.zshrc
```

4. Verify configuration:

```bash
eng config
```

### Using a Different Provider

To use a different AI provider (OpenAI, Anthropic via compatible proxy, local model):

```bash
# Example: OpenAI
export ENGLISH_OS_API_KEY="sk-..."
export ENGLISH_OS_AI_BASE_URL="https://api.openai.com/v1"
export ENGLISH_OS_AI_MODEL="gpt-4"

# Example: Local model via LM Studio
export ENGLISH_OS_API_KEY="not-needed"
export ENGLISH_OS_AI_BASE_URL="http://localhost:1234/v1"
export ENGLISH_OS_AI_MODEL="local-model"
```

## Provider Implementation

### Provider Module

The provider is implemented in `src/core/ai/provider.ts`:

```typescript
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'

export function createEnglishModel(): LanguageModel | null {
  const apiKey = process.env.ENGLISH_OS_API_KEY
  const baseURL = process.env.ENGLISH_OS_AI_BASE_URL ?? 'https://opencode.ai/zen/go/v1'
  const modelId = process.env.ENGLISH_OS_AI_MODEL ?? 'deepseek-v4-flash'

  if (!apiKey) return null

  const provider = createOpenAICompatible({
    name: 'english-os',
    apiKey,
    baseURL,
  })

  return provider(modelId)
}

export function isAiConfigured(): boolean {
  return !!process.env.ENGLISH_OS_API_KEY
}

export function isAiAvailable(configAiEnabled: boolean | undefined): boolean {
  if (!process.env.ENGLISH_OS_API_KEY) return false
  if (configAiEnabled === false) return false
  return true
}
```

### Key Points

- Returns `null` when no API key is configured
- Uses default endpoint and model if not specified
- Can be disabled per-user via config even if key exists
- Provider name is 'english-os' for logging/debugging

## Prompts

Prompts are defined in `src/core/ai/prompts.ts`. Each prompt is a function that builds context-specific instructions.

### Speaking Feedback Prompt

```typescript
export function buildSpeakingFeedbackPrompt(
  transcript: string,
  level: string,
  promptDescription: string
): string {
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
```

### Writing Feedback Prompt

```typescript
export function buildWritingFeedbackPrompt(
  text: string,
  level: string,
  task: string
): string {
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
```

### Weekly Review Prompt

```typescript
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
```

### Grammar Explanation Prompt

```typescript
export function buildGrammarExplanationPrompt(topic: string, level: string): string {
  return `You are an English teacher. Explain the grammar topic "${topic}" to a ${level} level learner.

- Use simple English
- Include russian hints in parentheses where helpful
- Include 3 clear examples
- Keep it concise

Respond in plain text (not JSON).`
}
```

## Response Schemas

AI responses are validated using Zod schemas in `src/core/ai/schemas.ts`:

### Speaking Feedback Schema

```typescript
import { z } from 'zod'

export const SpeakingFeedbackSchema = z.object({
  fluency: z.number().int().min(0).max(100),
  grammar: z.number().int().min(0).max(100),
  vocabulary: z.number().int().min(0).max(100),
  clarity: z.number().int().min(0).max(100),
  strongPoint: z.string(),
  corrections: z.array(z.object({
    original: z.string(),
    corrected: z.string(),
    explanation: z.string(),
  })),
  mistakePatterns: z.array(z.string()),
  nextDrill: z.string(),
})

export type SpeakingFeedback = z.infer<typeof SpeakingFeedbackSchema>
```

### Writing Feedback Schema

```typescript
export const WritingFeedbackSchema = z.object({
  correctedVersion: z.string(),
  mainIssues: z.array(z.string()),
  vocabularyUpgrades: z.array(z.string()),
  cefrEstimate: z.enum(['A2', 'B1', 'B2', 'C1', 'C2']),
  nextTask: z.string(),
})

export type WritingFeedback = z.infer<typeof WritingFeedbackSchema>
```

### Weekly Review Schema

```typescript
export const WeeklyReviewSchema = z.object({
  overallProgress: z.string(),
  strengths: z.array(z.string()),
  areasToImprove: z.array(z.string()),
  nextWeekRecommendation: z.string(),
  encouragement: z.string(),
})

export type WeeklyReview = z.infer<typeof WeeklyReviewSchema>
```

## Feedback Processing

### Handling AI Responses

The feedback module processes AI responses:

```typescript
// src/core/ai/feedback.ts
import { generateText } from 'ai'
import { SpeakingFeedbackSchema } from './schemas.js'

export async function getSpeakingFeedback(
  model: LanguageModel,
  transcript: string,
  level: string,
  promptDescription: string
) {
  const prompt = buildSpeakingFeedbackPrompt(transcript, level, promptDescription)
  
  const { text } = await generateText({
    model,
    prompt,
  })
  
  // Parse and validate JSON
  try {
    const parsed = JSON.parse(text)
    return SpeakingFeedbackSchema.parse(parsed)
  } catch (error) {
    // Handle parsing or validation errors
    throw new Error('Invalid AI response format')
  }
}
```

### Error Handling

When AI fails or returns invalid data:

1. **Keep the learner's work** - The transcript or writing is still saved
2. **Show a friendly error** - "AI feedback temporarily unavailable"
3. **Log the session** - Progress is still recorded
4. **Continue the flow** - The learner can keep studying

Example error handling:

```typescript
if (!isAiConfigured()) {
  console.log('AI feedback not configured. Your session will still be saved.')
  // Save transcript without AI analysis
  return
}

try {
  const feedback = await getSpeakingFeedback(model, transcript, level, prompt)
  // Process and display feedback
} catch (error) {
  console.log('Could not get AI feedback. Your transcript was saved.')
  // Save transcript without AI analysis
}
```

## AI Responsibilities

### What AI Should Do

- Explain grammar in simple English with Russian hints
- Review speaking transcripts for grammar, vocabulary, clarity
- Review writing for corrections and improvements
- Extract recurring mistakes with pattern tags
- Suggest next drills based on errors
- Generate extra examples for lesson topics
- Produce weekly review summaries

### What AI Should Not Do

- Own the only copy of curriculum (lessons are local JSON)
- Silently change scores (scores use deterministic rules)
- Mark topics complete without checklist evidence
- Replace local deterministic exercises
- Require network access for normal study flow

## Prompt Design Principles

### Structured Output

Always request structured output (JSON) for:
- Speaking feedback (scores, corrections, patterns)
- Writing feedback (corrected text, issues, upgrades)
- Weekly reviews (progress, strengths, recommendations)

Plain text is acceptable for:
- Grammar explanations
- One-off examples

### Context Matters

Include in every prompt:
- Learner's CEFR level
- Original task description
- Relevant context from previous interactions

### Conciseness

AI responses should be concise:
- Scores are numbers, not paragraphs
- Corrections show original and fixed version
- Explanations are one sentence
- Next steps are specific and actionable

### Learner-Friendly Display

The UI transforms structured AI output into readable format:

```
Speaking Feedback

Fluency       62
Grammar       58
Vocabulary    66
Clarity       70

Strong point
You explained the project sequence clearly.

Fix next
Use Past Simple for finished project actions.

Corrections
1. I have worked on it last month -> I worked on it last month
2. We was building -> We were building

Next drill
Say 5 sentences about yesterday's work using Past Simple.
```

## Security Considerations

### API Key Storage

- Store only in environment variables
- Never commit to git
- Never log to console
- Never include in error messages

### Data Privacy

- Transcripts and writing are sent to the AI provider
- No personal identifying information is included
- Mistake patterns are extracted locally from AI feedback
- Learner can disable AI entirely via config

### Network Requests

- Only make requests when AI is explicitly requested
- Allow timeouts (30 seconds recommended)
- Retry once on transient failures
- Fail gracefully, never block the learning flow

## V2.0 Semantic Validation

V2.0 uses AI where deterministic validation cannot work:

### AI-Validated Exercise Types

| Exercise Type | V1.0 Validation | V2.0 Validation |
|---------------|-----------------|-----------------|
| Multiple choice | Exact string match | Exact string match |
| Fill blank | Exact string match | Includes matching + typo tolerance |
| Rewrite | N/A | Semantic equivalence |
| Translation | N/A | Translation accuracy |
| Free answer | N/A | Semantic rubric scoring |
| Speaking | AI feedback (optional) | AI fluency + grammar scoring |
| Writing | AI correction (optional) | AI correction + CEFR estimation |

### Semantic Validation Schema

```json
{
  "exerciseId": "ex-rewrite-1",
  "learnerAnswer": "The app was built by the team",
  "expectedAnswer": "The application was built by the development team",
  "validationType": "semantic",
  "result": {
    "correct": true,
    "confidence": 0.92,
    "feedback": "Correct meaning. Consider using 'application' for formal contexts.",
    "issues": []
  }
}
```

### Validation Pipeline

1. Deterministic check first (exact match, includes)
2. If deterministic fails, fall through to AI validation
3. AI returns correctness with confidence score
4. Low confidence (< 0.7) defaults to "needs human review"
5. Results cached per exercise-answer pair

## V2.0 AI Exercise Generation

AI can generate exercise content to supplement curated exercises:

### Generation Capabilities

| Task | Input | Output |
|------|-------|--------|
| Generate distractors | Correct answer + concept | Wrong answer options for MCQ |
| Generate examples | Concept + CEFR level | 3-5 example sentences |
| Generate paraphrases | Original sentence | Alternative formulations |
| Generate variants | Exercise template | Similar exercises with different content |
| Generate review exercises | Mistake patterns | Targeted review drills |

### Prompt Design for Generation

```typescript
export function buildDistractorPrompt(
  correctAnswer: string,
  concept: string,
  level: string
): string {
  return `You are an English teacher generating wrong answer options for a ${level} level exercise.
  
Correct answer: "${correctAnswer}"
Concept: ${concept}

Generate 3 plausible wrong answers that test real understanding:
- Each must be a common learner mistake for this concept
- Do NOT make them obviously wrong
- Do NOT include the correct answer
- Return as JSON array of strings

Respond ONLY with valid JSON.`
}
```

### Human Review Pipeline

AI-generated content follows a review pipeline:
1. Generated content is flagged as "AI-generated, unreviewed"
2. Content is NOT used in learner-facing exercises until reviewed
3. Human reviewer approves, edits, or rejects
4. Approved content becomes part of the permanent exercise bank
5. Generation-to-review ratio is tracked for quality metrics

### Quality Thresholds

- Distractor acceptance rate target: > 70%
- Example acceptance rate target: > 80%
- Review turnaround target: < 48 hours
- Auto-accept after 5 consecutive approvals (same generator)

## V2.0 Adaptive Difficulty

### Difficulty Calibration

AI helps calibrate exercise difficulty based on learner performance:

1. Exercise has base difficulty (1-10)
2. Learner's success rate on similar concepts is tracked
3. If success rate > 80%, difficulty increases
4. If success rate < 40%, difficulty decreases or prerequisite concept is surfaced
5. AI can generate easier/harder variants of the same exercise

### Challenge Targeting

The optimal challenge zone is:
- Success rate between 60-80%
- If too easy (> 80%), boredom risk
- If too hard (< 40%), frustration risk
- AI adjusts by: simplifying language, adding hints, reducing distractor count

## Testing AI Integration

### Mocking AI Calls

Tests should not make real network requests:

```typescript
// test example
import { vi } from 'vitest'

vi.mock('../../core/ai/provider.js', () => ({
  createEnglishModel: vi.fn(() => mockModel),
  isAiConfigured: vi.fn(() => true),
}))

vi.mock('ai', () => ({
  generateText: vi.fn(() => Promise.resolve({
    text: JSON.stringify({
      fluency: 70,
      grammar: 65,
      // ... other fields
    })
  })),
}))
```

### Testing Fallbacks

Always test the no-AI path:

```typescript
it('should save transcript when AI is not configured', async () => {
  vi.mocked(isAiConfigured).mockReturnValue(false)
  
  const result = await handleSpeakingSession(transcript)
  
  expect(result.saved).toBe(true)
  expect(result.feedback).toBeNull()
})
```

## Configuration in App

Users can enable/disable AI in the app config:

```bash
eng config
```

This shows current settings and allows toggling AI on/off without removing the API key.

Config file location: `~/.english-os/config.json`

```json
{
  "ai": {
    "enabled": true,
    "baseUrl": "https://opencode.ai/zen/go/v1",
    "model": "deepseek-v4-flash"
  }
}
```

Even if `enabled` is true, AI only works when `ENGLISH_OS_API_KEY` is set.
