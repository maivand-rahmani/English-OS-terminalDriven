# English OS 2.0 Agent Guide

## Purpose

English OS 2.0 is a fully terminal-driven English learning system. It should feel like a focused personal operating system for learning English: structured, stylish, fast, and useful every day.

Version 1.0 delivered the full learning system engine — complete and verified. Version 2.0 is now in active development: transforming the engine into a concept-driven, adaptive, curriculum-rich educational operating system.

The product teaches through five independent CEFR-aligned tracks:

- Grammar
- Vocabulary
- Listening
- Speaking
- Writing

The learner progresses from A2 to C2 through concrete topics, checklists, practice evidence, logs, mistakes, AI feedback, and weekly reviews. The terminal is not a thin wrapper around lessons. It is the whole product experience.

## Product Promise

The app helps the learner study English in a clear daily rhythm:

1. Open the terminal.
2. See today’s plan.
3. Study one or more lessons.
4. Practice grammar, vocabulary, listening, speaking, and writing.
5. Produce real output every day: spoken transcript or written answer.
6. Log the session.
7. Review mistakes and weak areas.
8. See visible progress toward the next CEFR level.

The system must reduce confusion. The learner should always know:

- What to study today.
- Why that topic matters.
- What counts as completing it.
- Which skill is weak.
- What to repeat next.
- Whether they actually practiced output.

## Release Strategy

### V1.0: Full System Engine (Complete ✓)

V1.0 delivered the complete app platform:

- Full-screen terminal dashboard.
- Direct command system.
- Local learner data.
- CEFR and five-track progress model.
- Daily plans.
- Topic checklists.
- Practice attempts.
- Speaking transcript mode.
- Writing mode.
- AI feedback.
- Mistake extraction and review.
- Weekly review.
- Scoring and weak-spot detection.
- Content-pack import, validation, listing, and lookup.
- Empty-library states when no lesson pack is installed (all complete).

V1.0 used internal fixtures for tests, but did not present itself as a curriculum release. Its job was to make the system ready for serious content packs.

### V2.0: Concept-Driven Learning OS (Active Development)

V2.0 is now in active development. The transformation follows 8 phases:

#### Phase 1: Foundation Stabilization
Content Registry, Pack Registry, Circular Dependency Detection, Controlled Vocabulary

#### Phase 2: Concept System
Concept Graph, Lesson↔Concept Mapping, Mastery Tracking

#### Phase 3: Curriculum Production
CEFR Blueprint, Lesson Standards, Exercise Templates, Full A2-C2 Curriculum

#### Phase 4: Planner Intelligence
Adaptive Planner, Prerequisite Enforcement, Mastery-Aware Scheduling, Difficulty Calibration

#### Phase 5: AI Validation & Generation
Semantic Validation, AI Exercise Generation, Human Review Pipeline

#### Phase 6: Resource System
Resource Schema, Resource Packs, Lesson-Resource Mapping, Listening/Reading Scheduling

#### Phase 7: Analytics & Retention
Spaced Repetition Engine, Concept Mastery Analytics, Forgetting Prediction, Learning Trends

#### Phase 8: Authoring Ecosystem
Content Authoring Tools, Quality Gates, Publishing System, Multi-Author Workflow

The v1.0 architecture was designed to make v2.0 possible without rewriting commands, scoring, or TUI screens. This is now being realized.

## Core Principles

### Terminal First

Everything must work from the terminal. Do not design this as a web app with a CLI wrapper.

The app should support both:

- A full-screen interactive TUI when running `eng`.
- Direct commands such as `eng start`, `eng lesson <lesson-id>`, `eng speak`, `eng log`, and `eng stats`.

### Local First

The learner’s history, progress, mistakes, and settings must live locally. AI is a coach and evaluator, not the source of truth.

The app must remain useful without an API key:

- Lessons work.
- Local exercises work.
- Logs work.
- Stats work.
- Checklists work.
- AI feedback is disabled with a clear setup message.

### English First, Russian Hints

The interface should be primarily English to create daily exposure. Russian can be used for:

- Grammar hints.
- Difficult explanations.
- Onboarding.
- Error explanations when the learner is A2 or B1.

Avoid turning the app into a Russian-language course. The terminal should gently push the learner into English.

### Daily Output Is Mandatory

Every daily plan must include at least one output task:

- Speaking transcript.
- Writing answer.
- AI roleplay response.
- Monologue preparation.

The system should clearly show when the learner studied passively but did not produce English.

### Checklists Beat Vibes

A topic is complete only when required checklist items are done. Examples:

- Learner understood the structure.
- Learner knows the common use cases.
- Learner wrote examples.
- Learner used the topic in speaking or writing.
- Learner passed a small practice threshold.
- Learner no longer confuses the topic with a nearby topic.

AI comments can support completion, but they should not silently mark topics complete.

## Target User

Primary user:

- Russian-speaking learner.
- Wants structured English learning.
- Likely technical or developer-adjacent.
- Wants general fluency plus professional/developer English.
- Comfortable using terminal tools.
- Needs discipline, tracking, and feedback.

The app should respect the learner’s time. It should feel like a serious tool, not a toy.

## CEFR Learning Model

### Levels

Supported levels:

- A2
- B1
- B2
- C1
- C2

Each level has five skill tracks. Tracks progress independently. A learner can be B1 in grammar and A2 in speaking.

### Tracks

#### Grammar

Focuses on structures, usage, contrastive mistakes, and production.

Example topics:

- A2: Present Simple, Past Simple, Future with `will` and `going to`, modal verbs, articles, prepositions.
- B1: Present Perfect, Past Continuous, First Conditional, comparatives, basic relative clauses.
- B2: Passive Voice, Second Conditional, Reported Speech, complex clauses, linking devices.
- C1: Inversion, advanced conditionals, nominalization, complex clause control.
- C2: nuance, register, emphasis, precision, advanced discourse control.

#### Vocabulary

Focuses on active vocabulary, collocations, phrases, and retrieval.

The app should distinguish:

- Passive recognition.
- Active recall.
- Correct use in sentence.
- Correct use in speech or writing.

#### Listening

Focuses on comprehension, segmentation, gist, details, accents, and shadowing.

For v1.0, listening support means the engine can schedule listening tasks, store listening progress, and run text/transcript-based comprehension or shadowing tasks from installed content packs. Streaming audio inside the app can wait.

#### Speaking

Focuses on monologues, answers, roleplays, fluency, structure, and self-correction.

For v1.0, speaking mode uses timed transcript practice:

1. App gives a prompt.
2. Timer starts.
3. Learner speaks aloud.
4. Learner types or pastes a transcript.
5. AI gives feedback on grammar, vocabulary, clarity, structure, and next drill.

#### Writing

Focuses on short practical output:

- Daily diary.
- Work update.
- Opinion paragraph.
- Bug report.
- Project explanation.
- Email/message.

AI can correct writing and store recurring mistakes.

## Curriculum Content Model

Curriculum should be stored as versioned local content files inside the project. Prefer JSON or TypeScript data modules validated by Zod.

V1.0 supports content packs. V2.0 extends this with concept metadata, taxonomy validation, and resource packs.

A content pack is an installable directory or archive that contains a manifest, lessons, exercises, prompts, and optional resource metadata. The app can validate and import a pack without changing application code.

Recommended content pack structure:

```text
pack-name/
  manifest.json
  lessons/
    grammar/
    vocabulary/
    listening/
    speaking/
    writing/
  prompts/
  resources/
  reviews/
```

**V2.0 additions:** Concept taxonomy files, concept graph metadata, resource packs with indexed external content, lesson-to-concept mappings.

Recommended manifest:

```ts
type ContentPackManifest = {
  id: string
  name: string
  version: string
  description: string
  author?: string
  license?: string
  levels: CefrLevel[]
  tracks: SkillTrack[]
  lessonCount: number
  resourceCount?: number
  minAppVersion: string
  createdAt: string
  updatedAt: string
}
```

Content pack rules:

- Pack IDs must be stable.
- Lesson IDs must be globally unique or namespaced by pack ID.
- Lessons must pass schema validation before import.
- Packs may be added, removed, or updated without deleting learner progress.
- Progress should reference `packId`, `packVersion`, and `lessonId`.
- If a referenced lesson disappears after a pack update, progress should remain visible as archived history.

Recommended content entity:

```ts
type Lesson = {
  id: string
  title: string
  level: 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
  track: 'grammar' | 'vocabulary' | 'listening' | 'speaking' | 'writing'
  estimatedMinutes: number
  tags: string[]
  prerequisites: string[]
  explanation: {
    english: string
    russianHint?: string
  }
  examples: Array<{
    english: string
    note?: string
  }>
  checklist: Array<{
    id: string
    label: string
    required: boolean
  }>
  exercises: Exercise[]
  productionTask?: ProductionTask
}
```

Recommended exercise entity:

```ts
type Exercise = {
  id: string
  type:
    | 'multiple-choice'
    | 'fill-blank'
    | 'rewrite'
    | 'translate'
    | 'free-answer'
    | 'shadowing'
    | 'monologue'
    | 'writing'
  prompt: string
  answer?: string | string[]
  explanation?: string
  skillWeights: Partial<Record<SkillTrack, number>>
}
```

Recommended production task:

```ts
type ProductionTask = {
  id: string
  mode: 'speaking' | 'writing'
  prompt: string
  minWords?: number
  minSeconds?: number
  feedbackRubric: string[]
}
```

## Progress Model

Progress should not be one global number. Track progress at several levels:

- Overall profile.
- CEFR level per skill.
- Score per skill from 0 to 100.
- Topic completion.
- Checklist completion.
- Exercise attempts.
- Mistake patterns.
- Daily streak.
- Weekly review history.

Recommended learner profile:

```ts
type LearnerProfile = {
  id: string
  displayName: string
  nativeLanguage: 'ru'
  targetLanguage: 'en'
  currentLevel: CefrLevel
  skillLevels: Record<SkillTrack, CefrLevel>
  skillScores: Record<SkillTrack, number>
  dailyGoalMinutes: number
  createdAt: string
  updatedAt: string
}
```

Recommended session log:

```ts
type StudySession = {
  id: string
  date: string
  durationMinutes: number
  tracks: SkillTrack[]
  lessonIds: string[]
  speakingMinutes: number
  writingWords: number
  mistakesCount: number
  outputDone: boolean
  notes?: string
  createdAt: string
}
```

Recommended mistake:

```ts
type Mistake = {
  id: string
  date: string
  track: SkillTrack
  level: CefrLevel
  topicId?: string
  original: string
  correction: string
  explanation: string
  patternTags: string[]
  severity: 'low' | 'medium' | 'high'
  resolved: boolean
}
```

## Storage

Use local JSON files for v1.0. Store user data outside the repository by default:

```text
~/.english-os/
  profile.json
  progress.json
  sessions.json
  mistakes.json
  reviews.json
  ai-feedback.json
  config.json
```

The app should create this directory on first run.

Recommended design:

- Use atomic writes where possible.
- Validate loaded JSON with Zod.
- If a file is missing, create defaults.
- If a file is invalid, show a friendly recovery message and write a backup before repairing.

## AI Provider

Use Vercel AI SDK with the OpenAI-compatible provider.

Packages:

- `ai`
- `@ai-sdk/openai-compatible`

The user provided the chat completion endpoint:

```text
https://opencode.ai/zen/go/v1/chat/completions
```

For `createOpenAICompatible`, use the base API URL, not the full chat completions path:

```text
https://opencode.ai/zen/go/v1
```

Model ID:

```text
deepseek-v4-flash
```

Recommended environment variables:

```text
ENGLISH_OS_API_KEY=...
ENGLISH_OS_AI_BASE_URL=https://opencode.ai/zen/go/v1
ENGLISH_OS_AI_MODEL=deepseek-v4-flash
```

Default values:

- `ENGLISH_OS_AI_BASE_URL`: `https://opencode.ai/zen/go/v1`
- `ENGLISH_OS_AI_MODEL`: `deepseek-v4-flash`

`ENGLISH_OS_API_KEY` is required only for AI features.

Recommended provider module:

```ts
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'

export function createEnglishModel() {
  const apiKey = process.env.ENGLISH_OS_API_KEY
  const baseURL = process.env.ENGLISH_OS_AI_BASE_URL ?? 'https://opencode.ai/zen/go/v1'
  const modelId = process.env.ENGLISH_OS_AI_MODEL ?? 'deepseek-v4-flash'

  if (!apiKey) {
    return null
  }

  const provider = createOpenAICompatible({
    name: 'english-os',
    apiKey,
    baseURL,
  })

  return provider(modelId)
}
```

## AI Responsibilities

AI should do:

- Explain grammar in simple English with Russian hints.
- Review speaking transcripts.
- Review writing.
- Extract recurring mistakes.
- Suggest next drills.
- Generate extra examples for a known lesson topic.
- Produce a short weekly review summary.

AI should not do:

- Own the only copy of curriculum.
- Silently change scores.
- Mark topics complete without checklist evidence.
- Replace local deterministic exercises.
- Require network access for normal study flow.

## AI Prompting Standards

AI responses should be structured and parseable. Prefer JSON for internal scoring flows.

Speaking feedback should include:

- Fluency score.
- Grammar score.
- Vocabulary score.
- Clarity score.
- Three corrected sentences.
- Mistake patterns.
- One short next drill.
- Encouraging but specific feedback.

Writing feedback should include:

- Corrected version.
- Main issues.
- Reusable rules.
- Vocabulary upgrades.
- CEFR estimate.
- Next writing task.

The app should always show learner-friendly output, not raw JSON.

## CLI Commands

### `eng`

Launches the full-screen dashboard TUI.

Dashboard must show:

- Greeting.
- Current overall CEFR level.
- Skill bars for five tracks.
- Today’s plan.
- Weakest skill.
- Due review count.
- Output status for today.
- Quick command hints.

### `eng start`

Creates or shows today’s learning plan.

Plan should include:

- Grammar task.
- Vocabulary task.
- Listening task.
- Speaking or writing output task.
- Review task.
- Estimated total minutes.

### `eng lesson <topic>`

Opens a lesson.

Must show:

- Title.
- CEFR level.
- Track.
- Explanation.
- Russian hint when available.
- Examples.
- Practice task.
- Checklist.

### `eng practice [track]`

Starts practice mode for one track or today’s weakest track.

Modes:

- Grammar drills.
- Vocabulary recall.
- Listening comprehension prompts.
- Speaking prompt preparation.
- Writing prompt.

### `eng speak`

Starts timed speaking transcript mode.

Flow:

1. Pick prompt based on level and weak topics.
2. Show timer target.
3. Learner speaks aloud.
4. Learner types or pastes transcript.
5. AI reviews if configured.
6. Store transcript metadata and mistakes.

### `eng write`

Starts writing practice.

Flow:

1. Pick task.
2. Learner writes answer.
3. AI reviews if configured.
4. Store corrected version and mistake patterns.

### `eng log`

Records a manual session.

Fields:

- Minutes studied.
- Tracks practiced.
- Topics.
- Speaking minutes.
- Writing words.
- Mistakes noticed.
- Notes.

### `eng stats`

Shows progress.

Must include:

- Skill scores.
- CEFR level per track.
- Completed topics.
- Daily streak.
- Weekly minutes.
- Output days this week.
- Top weak topics.
- Recommended next action.

### `eng review`

Runs review mode.

Must include:

- Due mistakes.
- Due topics.
- Quick recall prompts.
- Weekly reflection.

### `eng config`

Shows and updates local settings.

Settings:

- Daily goal minutes.
- Preferred UI language balance.
- AI enabled or disabled.
- Base URL.
- Model ID.
- Data directory.

### `eng content`

Manages lesson and resource packs.

Subcommands:

- `eng content list`: show installed packs, lesson counts, levels, tracks, and versions.
- `eng content validate <path>`: validate a pack before importing.
- `eng content import <path>`: copy or register a pack into the local content library.
- `eng content info <pack-id>`: show manifest, coverage, and included lessons/resources.

Rules:

- V1.0 must support adding lesson packs after release without code changes.
- Imported packs must be validated before they become active.
- Invalid packs must show actionable errors.
- Learner progress must reference stable lesson IDs, not file paths.
- Pack updates must not erase progress.

## Suggested Project Structure

```text
english-os/
  package.json
  tsconfig.json
  agent.md
  docs/
    development_docs/
      PLAN.md
      CHECKLIST.md
      DESIGN.md
  src/
    cli.tsx
    app/
      App.tsx
      routes.ts
    commands/
      start.ts
      lesson.ts
      practice.ts
      speak.ts
      write.ts
      log.ts
      stats.ts
      review.ts
      config.ts
      content.ts
    tui/
      components/
      screens/
      theme.ts
    core/
      ai/
      content/
      progress/
      scoring/
      storage/
      review/
      time/
    content/
      lessons/
      prompts/
      curriculum.ts
      packs/
    tests/
```

## Dependencies

### Runtime

- `typescript`: type-safe implementation.
- `tsx`: run TypeScript during development.
- `commander`: command routing and help output.
- `ink`: React renderer for terminal UI.
- `react`: required by Ink.
- `zod`: validate curriculum, config, and user data.
- `ai`: Vercel AI SDK.
- `@ai-sdk/openai-compatible`: OpenAI-compatible provider for the supplied endpoint.

### Terminal UX

- `ink-text-input`: text fields in the TUI.
- `ink-select-input`: menu selection.
- `ink-spinner`: loading states.
- `ink-table`: compact tables for stats and review lists.
- `chalk`: non-Ink command output styling.
- `ora`: spinner for non-TUI commands.

### Utilities

- `date-fns`: daily streaks, weekly ranges, review due dates.
- `nanoid`: stable local IDs.
- `string-width`: correct layout width for terminal text.
- `wrap-ansi`: wrap long terminal text safely.

### Testing

- `vitest`: unit and integration tests.
- `ink-testing-library`: render and snapshot Ink components.
- `execa`: run CLI smoke tests.
- `mock-stdin`: test interactive input.

### Quality

- `eslint`: linting.
- `prettier`: formatting.
- `@types/node`: Node.js types.

## Style Requirements

The UI should feel like a calm terminal dashboard, not a noisy game.

Use:

- Clear panels.
- Skill bars.
- Short labels.
- Strong contrast.
- Minimal but confident color.
- Keyboard-first navigation.
- Consistent command hints.

Avoid:

- Huge ASCII art on every screen.
- Long motivational paragraphs.
- Random colors.
- Overly cute language.
- Hiding important learning state.

## Recommended Terminal Palette

Use color with purpose:

- Green: completed, improvement, success.
- Yellow: due review, warning, needs attention.
- Red: high-severity mistake or missed output.
- Blue/cyan: navigation, links, current focus.
- Gray: secondary hints.
- White: primary text.

Do not make the whole app one color.

## Completion Rules

Topic completion requires:

- Required checklist items complete.
- Minimum exercise attempts complete.
- Minimum accuracy threshold reached where relevant.
- At least one production use for output-heavy topics.

Suggested thresholds:

- Grammar lesson: 80 percent on local drill plus one free sentence.
- Vocabulary set: 80 percent active recall plus five sentences across time.
- Speaking topic: transcript submitted plus feedback reviewed.
- Writing topic: writing submitted plus corrections reviewed.

## Scoring Rules

Skill scores should be deterministic and explainable.

Inputs:

- Lessons completed.
- Exercises attempted.
- Accuracy.
- Output tasks completed.
- Mistake severity.
- Review success.
- Consistency streak.

Scores should not jump wildly after one session. Use small increments and show why a score changed.

Example score event:

```ts
type ScoreEvent = {
  id: string
  date: string
  skill: SkillTrack
  delta: number
  reason: string
  source: 'lesson' | 'practice' | 'speaking' | 'writing' | 'review' | 'manual-log'
}
```

## Development Rules For Future Agents

When implementing this project:

- Keep the app terminal-only.
- Preserve local-first behavior.
- Do not require AI for core flows.
- Keep curriculum data structured and validated.
- Make every command useful in non-interactive mode.
- Make the TUI beautiful but readable in small terminals.
- Add tests for scoring and storage before adding complex features.
- Treat AI output as untrusted input and validate it.
- Never store API keys in project files.
- Keep user data outside the repository by default.
- Use context-mode strictly for ALL commands that may produce large output. Only use Bash for file mutations (`mkdir`, `mv`, `cp`, `rm`, `touch`), git writes (`add`, `commit`, `push`, `checkout`), navigation (`cd`, `pwd`), package management (`npm install`), and simple echo output. For test runs, git reads (`log`, `diff`), build output, CLI commands, API calls, data inspection, and any command where output may exceed 20 lines — use `ctx_execute`, `ctx_execute_file`, or `ctx_fetch_and_index` instead. Every KB of unnecessary context reduces response quality and speed.

## First Implementation Target

Version 1.0 should include:

- Project scaffold.
- `eng` dashboard.
- `eng start`.
- `eng content list`.
- `eng content validate <path>`.
- `eng content import <path>`.
- `eng lesson <lesson-id-from-installed-pack>`.
- `eng practice grammar`.
- `eng speak`.
- `eng write`.
- `eng log`.
- `eng stats`.
- Local storage.
- Content-pack schema, import, validation, and empty-library UX.
- AI feedback for speaking and writing.
- Tests for storage, scoring, and CLI smoke flows.

This is enough to make English OS a real extensible learning system. Version 2.0 should then add the large lesson/resource library on top of this engine.
