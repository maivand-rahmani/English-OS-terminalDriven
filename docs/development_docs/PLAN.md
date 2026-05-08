# Development Plan

## Goal

Build English OS 2.0 as a programmable adaptive language-learning operating system. V1.0 built the complete system engine. V2.0 transforms it into a concept-driven, curriculum-rich educational platform.

The implementation should deliver a complete learning loop:

1. The learner opens `eng`.
2. The app shows current status and today's plan.
3. The learner studies a lesson.
4. The learner practices.
5. The learner speaks or writes.
6. The app logs the session.
7. The app updates progress.
8. The app recommends the next action.

## Current Status

### V1.0: Complete (May 2026)

V1.0 delivered the full system engine:

- Complete CLI + TUI application shell
- Local JSON storage with Zod validation
- 10 CLI commands + 4 content subcommands
- 12 TUI screens with Ink/React
- CEFR-aligned 5-track progress model
- Daily plan generation with weak-skill targeting
- Speaking + writing output modes with AI feedback
- Mistake tracking, review scheduling, weekly summaries
- Content pack architecture (import, validate, list, info)
- 69 source files, 26 test files, full test coverage

## Release Strategy

### V1.0: Full System Engine (Complete)

V1.0 built the complete English OS platform with terminal app shell, command system, local learner database, CEFR progress model, topic/checklist engine, practice engine, speaking and writing flows, AI feedback, mistake tracking, daily planning, content-pack architecture, and validation tools. The system engine is complete and operational.

### V2.0: Concept-Driven Learning OS (Active Development)

V2.0 transforms the V1.0 system engine into a concept-driven adaptive learning platform:

- Replace lesson-centric architecture with concept-centric architecture
- Build Content Registry for O(1) lookups instead of O(n) scans
- Create Concept Graph with prerequisite/reinforcement edges
- Produce real CEFR-aligned curriculum (A2-C2)
- Build adaptive planner with mastery-aware scheduling
- Add AI semantic validation for open-ended exercises
- Integrate resource system (videos, articles, podcasts)
- Build analytics pipeline for retention tracking

## V2.0 Product Scope

### In Scope

- Content Registry with indexed lookups
- Concept Graph with prerequisite/reinforcement edges
- Controlled vocabulary taxonomy system
- CEFR-aligned curriculum production (A2-C2)
- Lesson-to-concept mapping
- Mastery tracking with confidence scores
- Adaptive daily planner
- Difficulty calibration
- AI semantic validation for open-ended exercises
- AI exercise generation
- Resource system (videos, articles, podcasts)
- Spaced repetition engine
- Learning analytics and retention tracking
- Content authoring tooling
- Content quality gates

### Out Of Scope

- Browser UI, mobile app, audio/video streaming infrastructure
- Real-time speech recognition, cloud sync, user accounts
- Multiplayer or social features, payment system

## Technical Stack

- **Runtime**: Node.js, TypeScript, ESM modules, tsx
- **CLI/TUI**: commander, ink, react, chalk, ora
- **AI**: ai, @ai-sdk/openai-compatible
  - Base URL: https://opencode.ai/zen/go/v1
  - Model: deepseek-v4-flash
  - API key env: ENGLISH_OS_API_KEY
- **Data**: Local JSON in ~/.english-os/, Zod validation, atomic writes
- **Testing**: vitest, ink-testing-library, execa, mock-stdin

## Architecture

### V1.0 Layers (Complete)

V1.0 was built with 5 layers:

- **CLI Layer**: Command parsing, routing, exit codes, help
- **TUI Layer**: Dashboard, navigation, forms, timers, visual feedback
- **Core Layer**: Curriculum lookup, progress, scoring, planning, AI orchestration
- **Storage Layer**: Data directory, JSON I/O, validation, backups
- **Content Layer**: Lessons, exercises, prompts, CEFR maps

Content is structured data, not hardcoded. V1.0 treated lessons as installable content packs addable without changing command handlers, scoring logic, or TUI screens.

### V2.0 Additions

- **Content Registry**: In-memory indexed lookups for O(1) access
- **Concept Graph**: Knowledge graph with prerequisite/reinforcement edges
- **Taxonomy System**: Controlled vocabulary with parent-child hierarchy
- **Mastery Engine**: Concept-level mastery tracking with decay modeling
- **Adaptive Planner**: Mastery-aware, prerequisite-respecting scheduler
- **Resource System**: External content integration (videos, articles, podcasts)
- **Analytics Pipeline**: Learning analytics and retention tracking

## Data Files

Runtime data in ~/.english-os/:

```text
profile.json, progress.json, sessions.json, mistakes.json
reviews.json, ai-feedback.json, config.json
```

V2 adds:

```text
concepts.json          # Concept mastery data
resources.json         # Resource progress
registry.json          # Content registry cache
```

### Config Defaults

```json
{
  "dailyGoalMinutes": 120,
  "uiLanguage": "en-ru-hints",
  "ai": {
    "enabled": true,
    "baseUrl": "https://opencode.ai/zen/go/v1",
    "model": "deepseek-v4-flash"
  },
  "dataDir": "~/.english-os"
}
```

### Initial Skill Scores

```json
{
  "grammar": 10,
  "vocabulary": 10,
  "listening": 5,
  "speaking": 5,
  "writing": 5
}
```

Do not pretend the learner is advanced before evidence exists.

## Milestones

### Milestone 1: Foundation Stabilization

**Deliverables**: Content Registry (O(1) lookups), Pack Registry, Taxonomy system, Circular dependency detection

**Acceptance**: No O(n) scans, registry rebuilds on changes, cycles detected, normalized taxonomy

### Milestone 2: Concept System

**Deliverables**: Concept Graph with edges, Lesson-to-concept mapping, Mastery tracking

**Acceptance**: Concepts independent of lessons, traversable prerequisite chains, mastery at concept level

### Milestone 3: Curriculum Production

**Deliverables**: CEFR blueprint (A2-C2), Lesson production standards, Exercise templates

**Acceptance**: Lessons cover specific concepts, minimum 5 exercises, production tasks required

### Milestone 4: Planner Intelligence

**Deliverables**: Adaptive planner, Difficulty calibration

**Acceptance**: Respects prerequisites, prioritizes weak concepts, adapts difficulty to performance

### Milestone 5: AI Validation And Generation

**Deliverables**: Semantic validation, Exercise generation

**Acceptance**: AI validates open-ended answers, deterministic for exact matches, human review pipeline

### Milestone 6: Resource System

**Deliverables**: Resource schema, Resource packs, Watch/read scheduling

**Acceptance**: Resources as packs, lesson/concept links, transcript support, daily plan integration

### Milestone 7: Analytics And Retention

**Deliverables**: Spaced repetition engine, Learning analytics

**Acceptance**: SRS with ease factors/forgetting curves, concept heatmaps, weak area detection

### Milestone 8: Authoring Ecosystem

**Deliverables**: Content authoring tooling, Quality gates

**Acceptance**: Lesson templates, validation catches missing fields, quality scoring

## AI Integration

**Provider**: Single module, env var reading, null when no key, error wrapping. The user-provided endpoint includes `/chat/completions`. Provider receives base URL only.

**Prompts**: Separate for speaking, writing, grammar, weekly review, semantic validation, generation. Internal prompts ask for JSON. UI renders friendly text from validated JSON.

**Failure Handling**: Keep learner work, show short error, confirm session logged, no progress loss.

## Test Strategy

### Unit Tests

Cover storage, schemas, Content Registry, Concept Graph, mastery, planning, and scoring.

### Component Tests

Cover dashboard, skill bars, checklists, lesson/stats screens, and concept visualization.

### CLI Smoke Tests

Cover eng --help, start, lesson, stats, and invalid handling.

### AI Tests

Use mocked model calls. Cover JSON parsing, API errors, missing key, and semantic validation.

## Implementation Order

1. Content Registry and Pack Registry
2. Controlled vocabulary taxonomy
3. Concept Graph with edges
4. Lesson-to-concept mapping
5. Mastery tracking
6. Adaptive planner
7. Difficulty calibration
8. CEFR curriculum production
9. AI semantic validation
10. AI exercise generation
11. Resource system
12. Spaced repetition
13. Analytics pipeline
14. Authoring tooling
15. Quality gates

This order stabilizes the architecture before scaling content production.

## Definition Of Done For V2.0

V2.0 is done when:

- Content Registry provides O(1) lookups
- Concept Graph connects all lessons
- Curriculum covers A2-C2 with production quality
- Planner adapts to learner mastery
- AI validates open-ended exercises
- Resource system integrates external content
- Analytics track retention
- Authoring tools exist
- All tests pass

The system succeeds when:

- Lessons are modular
- Concepts are measurable
- Planning is adaptive
- Review is intelligent
- Curriculum scales cleanly
- AI enhances rather than replaces pedagogy
- New packs can be installed safely
- Learners receive the right challenge at the right time

At that point English OS becomes **an educational operating system**.

## V2.0 Master Architecture Reference

For the complete 8-phase V2.0 architecture plan, see CHECKLIST.md lines 407-1401:

1. **Foundation Stabilization** - Content Registry, Pack Registry, Taxonomy
2. **Concept System** - Concept Graph, Lesson-Concept Mapping, Mastery Tracking
3. **Curriculum Production** - CEFR Roadmap, Lesson Standards, Exercise Templates
4. **Planner Intelligence** - Adaptive Planner, Difficulty Calibration
5. **AI Validation And Generation** - Semantic Validation, Exercise Generation
6. **Resource System** - Resource Schema, Resource Packs, Scheduling
7. **Analytics And Retention** - Spaced Repetition, Learning Analytics
8. **Authoring Ecosystem** - Author Tooling, Quality Gates

## Critical Architectural Rules

### NEVER

- Tie progress to lessons only
- Use free-form tags at scale
- Rely purely on string comparison
- Make AI responsible for pedagogy
- Scan disk repeatedly
- Allow uncontrolled metadata

### ALWAYS

- Track concept mastery
- Validate curriculum structure
- Normalize taxonomy
- Separate deterministic vs AI logic
- Preserve modular pack architecture
- Treat lessons as concept containers

The differentiator is NOT AI. The differentiator is concept architecture, curriculum intelligence, adaptive planning, educational systems design, and scalable content infrastructure.
