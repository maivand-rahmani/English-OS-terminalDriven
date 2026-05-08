# Content Pack Format

This document describes how to create content packs for English OS. Content packs contain lessons, exercises, and resources that learners study. They can be shared, versioned, and imported without changing the application code.

> **V2.0 Update**: Content packs now support concept-based learning, controlled taxonomy tags,
> external resources, and V2 exercise schemas with difficulty metadata and AI validation.
> All V1.0 content formats remain valid. V2.0 fields are optional for backward compatibility.

## Content Pack Structure

A content pack is a directory with this structure:

```
pack-name/
  manifest.json          # Pack metadata
  lessons/               # Lesson files organized by track
    grammar/
      a2-present-simple.json
      a2-past-simple.json
      b1-present-perfect.json
    vocabulary/
      a2-daily-routines.json
      b1-work-verbs.json
    listening/
      b1-podcast-comprehension.json
    speaking/
      b1-project-explanation.json
    writing/
      b1-email-writing.json
```

## Manifest File

Every content pack must have a `manifest.json` file at the root:

```json
{
  "id": "b1-core",
  "name": "B1 Core Grammar and Vocabulary",
  "version": "1.0.0",
  "description": "Essential grammar and vocabulary for B1 level learners",
  "author": "Your Name",
  "license": "MIT",
  "levels": ["B1"],
  "tracks": ["grammar", "vocabulary"],
  "lessonCount": 42,
  "resourceCount": 18,
  "minAppVersion": "1.0.0",
  "createdAt": "2026-01-15T00:00:00Z",
  "updatedAt": "2026-01-15T00:00:00Z"
}
```

### Manifest Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique pack identifier (kebab-case, no spaces) |
| `name` | string | Yes | Human-readable pack name |
| `version` | string | Yes | Semver version (e.g., "1.0.0") |
| `description` | string | Yes | Brief description of pack contents |
| `author` | string | No | Author or organization name |
| `license` | string | No | License identifier (MIT, CC-BY, etc.) |
| `levels` | array | Yes | CEFR levels included (A2, B1, B2, C1, C2) |
| `tracks` | array | Yes | Skill tracks included (grammar, vocabulary, listening, speaking, writing) |
| `lessonCount` | number | Yes | Total number of lessons |
| `resourceCount` | number | No | Number of external resources referenced |
| `minAppVersion` | string | Yes | Minimum English OS version required |
| `createdAt` | string | Yes | ISO 8601 creation timestamp |
| `updatedAt` | string | Yes | ISO 8601 last update timestamp |

## Lesson File Format

Each lesson is a JSON file with this structure:

```json
{
  "id": "b1-present-perfect",
  "title": "Present Perfect Tense",
  "level": "B1",
  "track": "grammar",
  "estimatedMinutes": 25,
  "tags": ["tenses", "past-to-present", "experience"],
  "prerequisites": ["a2-past-simple", "a2-have-auxiliary"],
  "explanation": {
    "english": "Use Present Perfect for actions that started in the past and continue to now, or for life experience when the exact time is not important. Form: have/has + past participle.",
    "russianHint": "Present Perfect часто говорит об опыте или результате сейчас. Если есть точное время (yesterday / last week / in 2020), чаще нужен Past Simple."
  },
  "examples": [
    {
      "english": "I have lived in London for three years.",
      "note": "Still living there now"
    },
    {
      "english": "She has visited Paris twice.",
      "note": "Experience, exact times not mentioned"
    },
    {
      "english": "We have already finished the project.",
      "note": "Recent completion with present relevance"
    }
  ],
  "checklist": [
    {
      "id": "understand-structure",
      "label": "I understand the have/has + past participle structure",
      "required": true
    },
    {
      "id": "know-when-to-use",
      "label": "I know when to use Present Perfect vs Past Simple",
      "required": true
    },
    {
      "id": "write-examples",
      "label": "I wrote 3 original examples",
      "required": true
    },
    {
      "id": "recognize-time-markers",
      "label": "I can identify time markers (already, yet, since, for)",
      "required": false
    }
  ],
  "exercises": [
    {
      "id": "ex-1",
      "type": "fill-blank",
      "prompt": "I _____ (live) here since 2020.",
      "answer": "have lived",
      "explanation": "Use Present Perfect with 'since' for actions continuing to now",
      "skillWeights": { "grammar": 1.0 }
    },
    {
      "id": "ex-2",
      "type": "multiple-choice",
      "prompt": "Which is correct: 'I have seen that movie yesterday' or 'I saw that movie yesterday'?",
      "answer": "I saw that movie yesterday",
      "explanation": "Use Past Simple with specific past time markers like 'yesterday'",
      "skillWeights": { "grammar": 1.0 }
    },
    {
      "id": "ex-3",
      "type": "rewrite",
      "prompt": "Rewrite using Present Perfect: 'I started learning English in 2019 and I still learn it.'",
      "answer": "I have learned English since 2019",
      "explanation": "Present Perfect works with 'since' for continuing actions",
      "skillWeights": { "grammar": 1.0 }
    }
  ],
  "productionTask": {
    "id": "speak-experience",
    "mode": "speaking",
    "prompt": "Talk about your life experience for 2 minutes. Mention: countries you have visited, books you have read, skills you have learned.",
    "minSeconds": 90,
    "feedbackRubric": [
      "Correct use of Present Perfect for experience",
      "Appropriate contrast with Past Simple when giving specific times",
      "Natural fluency and structure",
      "Clear pronunciation"
    ]
  }
}
```

## Lesson Fields

### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique lesson identifier (kebab-case) |
| `title` | string | Lesson title shown to learners |
| `level` | string | CEFR level: A2, B1, B2, C1, or C2 |
| `track` | string | Skill track: grammar, vocabulary, listening, speaking, or writing |
| `estimatedMinutes` | number | Estimated time to complete |
| `tags` | array | Tags for categorization and search |
| `prerequisites` | array | IDs of lessons to complete first |
| `explanation` | object | Teaching content with english and optional russianHint |
| `examples` | array | Example sentences with optional notes |
| `checklist` | array | Completion criteria |
| `exercises` | array | Practice exercises |

### Optional Fields

| Field | Type | Description |
|-------|------|-------------|
| `productionTask` | object | Speaking or writing output task |

## V2.0 Lesson Fields (Optional Additions)

V2.0 lessons add concept references for the Concept Graph:

| Field | Type | Description |
|-------|------|-------------|
| `concepts` | array | Concept IDs covered by this lesson |
| `difficulty` | number | Lesson difficulty 1-10 |
| `reviewHooks` | array | Related topics for review integration |

### Example V2.0 Lesson Fragment

```json
{
  "id": "b1-present-perfect",
  "title": "Present Perfect Tense",
  "level": "B1",
  "track": "grammar",
  "concepts": ["grammar/verb-tense/present-perfect", "grammar/time-expressions", "function/experience"],
  "difficulty": 5,
  "reviewHooks": ["past-simple-contrast", "time-expression-review"],
  "estimatedMinutes": 25,
  "metadata": {
    "author": "English OS Team",
    "reviewed": true,
    "qualityScore": 4.5
  }
}
```

## Explanation Object

```json
{
  "english": "Main explanation in clear, simple English",
  "russianHint": "Optional Russian translation or clarification for A2/B1 learners"
}
```

The Russian hint is optional but recommended for grammar explanations at A2 and B1 levels.

## Example Objects

```json
{
  "english": "The example sentence in English",
  "note": "Optional note explaining context or usage"
}
```

Include 2-5 examples per lesson. Notes help learners understand nuance.

## Checklist Items

```json
{
  "id": "unique-item-id",
  "label": "Human-readable description of what to do",
  "required": true
}
```

- Required items must be completed to finish the lesson
- Optional items provide extra practice but are not mandatory
- IDs should be unique within the lesson

## Exercise Types

### Multiple Choice

```json
{
  "id": "ex-1",
  "type": "multiple-choice",
  "prompt": "The question text",
  "answer": "The correct answer text",
  "explanation": "Why this is correct",
  "skillWeights": { "grammar": 1.0 }
}
```

### Fill in the Blank

```json
{
  "id": "ex-2",
  "type": "fill-blank",
  "prompt": "Complete the sentence: I _____ (go) to the store.",
  "answer": "went",
  "explanation": "Use Past Simple for completed past actions",
  "skillWeights": { "grammar": 1.0 }
}
```

### Rewrite

```json
{
  "id": "ex-3",
  "type": "rewrite",
  "prompt": "Rewrite in passive voice: 'The team built the app.'",
  "answer": "The app was built by the team",
  "explanation": "Passive voice: object + be + past participle + by + subject",
  "skillWeights": { "grammar": 1.0 }
}
```

### Translation

```json
{
  "id": "ex-4",
  "type": "translate",
  "prompt": "Translate to English: Я работаю программистом.",
  "answer": ["I work as a programmer", "I'm a programmer"],
  "explanation": "Use 'work as' for professions or simple 'I'm a'",
  "skillWeights": { "vocabulary": 0.5, "grammar": 0.5 }
}
```

Note: Answer can be a string or array of acceptable answers.

### Free Answer

```json
{
  "id": "ex-5",
  "type": "free-answer",
  "prompt": "Explain the difference between 'say' and 'tell' in your own words.",
  "explanation": "Reference answer: 'Say' is used without a direct object person. 'Tell' requires a person.",
  "skillWeights": { "vocabulary": 1.0 }
}
```

Free answer exercises do not have a single correct answer. The explanation provides guidance.

### Shadowing (Listening)

```json
{
  "id": "ex-6",
  "type": "shadowing",
  "prompt": "Listen to the audio and repeat. Focus on intonation and rhythm.",
  "explanation": "Shadowing improves pronunciation and listening simultaneously",
  "skillWeights": { "listening": 0.5, "speaking": 0.5 }
}
```

### Monologue (Speaking)

```json
{
  "id": "ex-7",
  "type": "monologue",
  "prompt": "Speak for 1 minute about your typical workday.",
  "explanation": "Practice fluency by speaking continuously without stopping",
  "skillWeights": { "speaking": 1.0 }
}
```

### Writing

```json
{
  "id": "ex-8",
  "type": "writing",
  "prompt": "Write a short email (50-75 words) to your team about a project delay.",
  "explanation": "Practice professional written communication",
  "skillWeights": { "writing": 1.0 }
}
```

## V2 Exercise Schema

V2.0 introduces an extended exercise schema with concept mapping, difficulty, and AI validation support:

```json
{
  "id": "ex-1",
  "type": "fill-blank",
  "concepts": ["grammar/verb-tense/present-perfect"],
  "difficulty": 4,
  "prompt": "I _____ (live) here since 2020.",
  "answers": ["have lived", "'ve lived"],
  "validation": "exact",
  "explanation": "Use Present Perfect with 'since' for actions continuing to now",
  "hints": ["Think about actions that started in the past and continue"],
  "hintLevel": "B1",
  "skillWeights": { "grammar": 1.0 },
  "aiValidation": false
}
```

### V2 Exercise Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `concepts` | array | No | Concept IDs this exercise tests |
| `difficulty` | number | No | Difficulty 1-10 for adaptive calibration |
| `answers` | array | Yes* | Array of acceptable answers (replaces single `answer`) |
| `validation` | string | No | Validation mode: 'exact', 'includes', 'semantic', 'regex' |
| `hints` | array | No | Progressive hints shown on wrong attempts |
| `hintLevel` | string | No | CEFR level for hint language |
| `aiValidation` | boolean | No | Use AI for semantic validation (default: false) |
| `distractors` | array | No | Wrong answer options for MCQ generation |

*Note: V1.0 single `answer` field is still accepted. V2.0 prefers `answers` array for multiple acceptable variants.

## Production Tasks

Production tasks are larger output activities that appear at the end of lessons:

```json
{
  "id": "unique-task-id",
  "mode": "speaking",  // or "writing"
  "prompt": "Detailed instructions for the learner",
  "minWords": 100,     // for writing
  "minSeconds": 120,   // for speaking
  "feedbackRubric": ["Criteria 1", "Criteria 2", "Criteria 3"]
}
```

### Speaking Production Task

```json
{
  "id": "speak-project",
  "mode": "speaking",
  "prompt": "Explain your last project to a colleague. Cover: what it was, your role, challenges, results.",
  "minSeconds": 90,
  "feedbackRubric": [
    "Clear structure with beginning, middle, end",
    "Appropriate technical vocabulary",
    "Correct past tense usage",
    "Fluent delivery without long pauses"
  ]
}
```

### Writing Production Task

```json
{
  "id": "write-email",
  "mode": "writing",
  "prompt": "Write an email to a client explaining a 2-day delay. Apologize, explain briefly, offer compensation.",
  "minWords": 75,
  "feedbackRubric": [
    "Professional and polite tone",
    "Clear explanation of the situation",
    "Appropriate apology",
    "Correct grammar and spelling"
  ]
}
```

## Resource System (V2.0)

V2.0 introduces external learning resources that can be scheduled into daily plans:

### Resource Pack Structure

```
pack-name/
  resources/
    youtube/
    articles/
    podcasts/
    dialogues/
```

### Resource Schema

```json
{
  "id": "yt-present-perfect-intro",
  "type": "youtube",
  "title": "Present Perfect - English with Lucy",
  "url": "https://youtube.com/watch?v=...",
  "transcript": "Optional transcript text...",
  "level": "B1",
  "concepts": ["grammar/verb-tense/present-perfect"],
  "duration": 12,
  "source": "YouTube",
  "language": "en"
}
```

### Resource Types

- `youtube` - YouTube video with optional transcript
- `article` - Web article or blog post
- `podcast` - Audio podcast episode
- `audio` - Standalone audio file
- `transcript` - Text transcript for reading/listening
- `dialogue` - Scripted dialogue for shadowing
- `pronunciation` - Pronunciation sample

### Lesson-Resource Mapping

Lessons can reference resources:

```json
{
  "id": "b1-present-perfect",
  "resources": ["yt-present-perfect-intro", "article-present-perfect-guide"]
}
```

## Controlled Taxonomy (V2.0)

V2.0 replaces free-form tags with a controlled taxonomy hierarchy:

### Taxonomy Format

```
grammar/verb-tense/present-simple
grammar/verb-tense/present-perfect
grammar/verb-tense/past-simple
grammar/articles/definite
grammar/articles/indefinite
vocabulary/workplace/meetings
vocabulary/workplace/emails
function/self-introduction
function/opinions
topic/travel
topic/technology
```

### Taxonomy Rules

- Hierarchical with / separator
- Minimum 2 levels, maximum 4 levels
- Normalized to kebab-case
- Aliases supported for search

### Validation

- Taxonomy terms must exist in registry
- Terms cannot be created ad-hoc in lessons
- Taxonomy registry bundled with packs

## Skill Weights

Exercises can affect multiple skills. Use `skillWeights` to specify:

```json
{
  "skillWeights": {
    "grammar": 0.6,
    "vocabulary": 0.4
  }
}
```

Weights should sum to 1.0. If not specified, the exercise counts fully toward the lesson's primary track.

## CEFR Level Guidelines

### A2 (Elementary)

- Simple present, past, future
- Basic modals (can, must, should)
- Common prepositions
- Everyday vocabulary (500-1000 words)
- Simple sentence structures
- Russian hints encouraged

### B1 (Intermediate)

- Present Perfect vs Past Simple
- Conditionals (first)
- Comparatives and superlatives
- Work and leisure vocabulary (1500-2000 words)
- Relative clauses (basic)
- Some Russian hints for complex topics

### B2 (Upper-Intermediate)

- All conditionals
- Passive voice (all tenses)
- Reported speech
- Abstract and technical vocabulary (2500-3500 words)
- Complex sentences
- Minimal Russian hints

### C1 (Advanced)

- Inversion
- Advanced conditionals and subjunctive
- Nominalization
- Academic and professional vocabulary (4000-5000 words)
- Nuanced register and tone
- No Russian hints

### C2 (Mastery)

- Sophisticated structures
- Idiomatic expressions
- Near-native vocabulary (5000+ words)
- Precise register control
- Academic and literary texts
- No Russian hints

## Validation

Before importing a pack, validate it:

```bash
eng content validate ./path/to/pack
```

Validation checks:
- Manifest schema compliance
- All required fields present
- Lesson IDs are unique
- Lesson schemas are valid
- Prerequisites reference existing lessons
- No circular dependencies

## Best Practices

### Lesson IDs

Use consistent naming:
- `{level}-{topic}`: `b1-present-perfect`
- `{level}-{category}-{specific}`: `b1-verbs-phrasal`
- Keep IDs stable across pack versions

### Progress References

Learner progress references lesson IDs. If you change an ID, learners lose their progress for that lesson.

### Pack Size

- Keep packs focused (one level or one track)
- 20-50 lessons per pack is a good size
- Larger packs are harder to validate and maintain

### Prerequisites

- Build prerequisite chains carefully
- Do not create circular dependencies
- Mark truly foundational lessons as prerequisites
- Too many prerequisites block progress; too few create confusion

### Exercises

- Include 3-5 exercises per lesson
- Mix exercise types for variety
- Progress from easier to harder
- Always include explanations

### Content Quality

- Proofread all text
- Test exercises yourself
- Get feedback from learners
- Update based on mistake patterns

## Example Complete Pack

```
b1-grammar-core/
  manifest.json
  lessons/
    grammar/
      b1-present-perfect.json
      b1-past-perfect.json
      b1-future-forms.json
      b1-conditionals-first.json
      b1-passive-voice.json
      b1-reported-speech.json
      b1-relative-clauses.json
      b1-gerunds-infinitives.json
```

## Publishing Packs

To share a content pack:

1. Create a GitHub repository
2. Include README with pack description
3. Tag releases with semantic versions
4. Provide installation instructions
5. Accept feedback and issue reports

## Versioning

Follow semantic versioning:

- **Major** (1.0.0 -> 2.0.0): Breaking changes, removed lessons
- **Minor** (1.0.0 -> 1.1.0): New lessons, new features
- **Patch** (1.0.0 -> 1.0.1): Fixes, corrections, improvements

Always update `updatedAt` when releasing a new version.
