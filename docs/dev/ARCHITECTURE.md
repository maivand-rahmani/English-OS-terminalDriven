# Architecture

This document describes the architecture of English OS 2.0. It explains how the system is organized, the responsibilities of each layer, and how data flows through the application.

## Overview

English OS is a terminal-native application built with TypeScript and Node.js. It follows a layered architecture that separates concerns and keeps the codebase maintainable. The architecture supports both interactive terminal UI (TUI) and direct command-line usage.

## Design Principles

1. **Terminal First** - Everything works from the terminal. The app is not a web app with a CLI wrapper.
2. **Local First** - All learner data lives locally. AI is a coach, not the source of truth.
3. **Layered Separation** - Each layer has clear responsibilities and minimal dependencies on other layers.
4. **Testability** - Business logic is testable without rendering terminal UI or making network calls.

## Architecture Layers

The system is organized into five layers, from user-facing to infrastructure:

```
CLI Layer       (command parsing, routing)
    |
TUI Layer       (Ink/React components, screens)
    |
Core Layer      (business logic, planning, scoring)
    |
Storage Layer   (JSON persistence, file I/O)
    |
Content Layer   (lesson packs, curriculum data)
```

## V2.0 Architecture Evolution

V1.0 established a five-layer architecture (CLI → TUI → Core → Storage → Content).
V2.0 adds new subsystems while preserving this layering:

┌─────────────────────────────────────────────────────┐
│                   V2.0 ADDITIONS                      │
├─────────────────────────────────────────────────────┤
│ Content Registry    │  Concept Graph                  │
│ (in-memory index)   │  (prerequisite/reinforcement)   │
├─────────────────────┼─────────────────────────────────┤
│ Adaptive Planner    │  Resource System                │
│ (mastery-aware)     │  (external materials)           │
├─────────────────────┼─────────────────────────────────┤
│ Analytics Pipeline  │  Authoring Tools                │
│ (retention trends)  │  (content creation)             │
└─────────────────────┴─────────────────────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────────────────────────────────────────┐
│              V1.0 FOUNDATION (5 Layers)              │
│  CLI → TUI → Core → Storage → Content               │
└─────────────────────────────────────────────────────┘

### CLI Layer

**Location**: `src/commands/`, `src/cli.tsx`

**Responsibilities**:
- Parse command-line arguments
- Route to appropriate handlers
- Set process exit codes
- Display command help

**Key Files**:
- `src/cli.tsx` - Entry point, Commander setup
- `src/commands/index.ts` - Command definitions
- `src/commands/start.ts`, `lesson.ts`, `practice.ts`, etc. - Individual command handlers

**Rules**:
- No business logic in this layer
- Delegate to Core layer for data operations
- Use TUI layer for interactive flows

### TUI Layer

**Location**: `src/tui/`

**Responsibilities**:
- Render full-screen terminal interface
- Handle user input and navigation
- Display lessons, stats, and feedback
- Manage interactive timers and forms

**Key Files**:
- `src/tui/App.tsx` - Main app component with routing
- `src/tui/screens/*.tsx` - Individual screens (Dashboard, Lesson, Stats, etc.)
- `src/tui/components/*.tsx` - Reusable components (SkillBar, CommandBar, etc.)
- `src/tui/theme.ts` - Color and styling constants

**Rules**:
- Receive prepared view models from Core layer
- Keep presentation logic separate from business logic
- Support keyboard navigation (arrows, Enter, q, Esc)
- Handle terminal resizing gracefully

### Core Layer

**Location**: `src/core/`

**Responsibilities**:
- Business logic and domain operations
- Curriculum lookup and content selection
- Progress calculation and scoring
- Review scheduling and mistake tracking
- Daily plan generation
- AI request orchestration

**Submodules**:

#### AI (`src/core/ai/`)
- `provider.ts` - AI model provider setup
- `prompts.ts` - Prompt templates for speaking, writing, weekly reviews
- `feedback.ts` - Feedback processing and validation
- `schemas.ts` - Zod schemas for AI response validation

#### Content (`src/core/content/`)
- `packs.ts` - Content pack loading and management
- `selectors.ts` - Lesson selection and filtering
- `schemas.ts` - Zod schemas for lessons, exercises, manifests
- `validate.ts` - Pack validation logic

#### Planning (`src/core/planner/`)
- `generate.ts` - Daily plan generation
- `schema.ts` - Plan data structures

#### Progress (`src/core/progress/`)
- `completion.ts` - Topic completion tracking
- `scoring.ts` - Skill score calculation
- `levels.ts` - CEFR level management
- `exercises.ts` - Exercise attempt tracking
- `mistakes.ts` - Mistake recording and patterns
- `weakSpots.ts` - Weak area detection

#### Review (`src/core/review/`)
- `scheduler.ts` - Review scheduling algorithm
- `intervals.ts` - Spaced repetition intervals
- `summary.ts` - Weekly summary generation

#### Storage (`src/core/storage/`)
- `paths.ts` - Data directory resolution
- `jsonStore.ts` - Atomic JSON read/write
- `defaults.ts` - Default data creation

#### Schemas (`src/core/schemas/`)
- `common.ts` - Shared types (CEFR levels, skill tracks)
- `profile.ts` - Learner profile schema
- `progress.ts` - Progress and scores schema
- `config.ts` - Configuration schema

#### Content Registry (V2.0 New)
- In-memory index for O(1) content lookups
- Maps: lessonsById, conceptsById, exercisesByConcept, lessonsByTrack, lessonsByLevel
- Lazy loading with cache invalidation
- Auto-regenerated on pack import/remove
- Registry serialization for fast startup

#### Concept Graph (V2.0 New)
- Directed acyclic graph of learning concepts
- Prerequisite edges (concept A → concept B requires A first)
- Reinforcement edges (related concepts that strengthen each other)
- Contrast relationships (easily confused concepts)
- Topological ordering for curriculum sequencing
- Mastery scores per concept (0.0-1.0)
- Forgetting risk prediction

#### Adaptive Planner (V2.0 New)
- Mastery-aware daily plan generation
- Prerequisite enforcement (don't skip foundations)
- Forgetting risk prioritization
- Interleaving across concept domains
- Session balancing (variety within a session)
- Difficulty calibration based on success rate

#### Resource System (V2.0 New)
- External learning material integration
- Resource types: YouTube, article, podcast, audio, transcript, dialogue
- Resource schema with CEFR level, concept tags, duration
- Lesson-resource mapping
- Watch/read scheduling into daily plans

#### Analytics (V2.0 New)
- Concept mastery heatmaps
- Weak area detection across concepts
- Retention trend analysis
- Curriculum bottleneck identification
- Time-to-mastery estimates
- Learning pace recommendations

**Rules**:
- Pure functions where possible
- No direct file system calls (use Storage layer)
- No terminal rendering (return data structures)
- Fully testable without UI or network

### Storage Layer

**Location**: `src/core/storage/`

**Responsibilities**:
- Locate and create data directory
- Read and write JSON files
- Validate loaded data with Zod
- Create backups on corruption
- Handle atomic writes

**Key Files**:
- `src/core/storage/paths.ts` - Resolves `~/.english-os/` directory
- `src/core/storage/jsonStore.ts` - Safe JSON persistence
- `src/core/storage/defaults.ts` - Creates default files on first run

**Data Directory Structure**:
```
~/.english-os/
  profile.json
  progress.json
  sessions.json
  mistakes.json
  reviews.json
  ai-feedback.json
  config.json
  content/
    <pack-id>/
      manifest.json
      lessons/
```

**Rules**:
- Only layer that calls `fs` module directly
- Validate all loaded data before returning
- Create `.bak` files before overwriting corrupted data
- Use atomic writes (write to temp, then rename)

### Content Layer

**Location**: `src/content/`, `~/.english-os/content/`

**Responsibilities**:
- Store lessons, exercises, and prompts
- Define CEFR skill mappings
- Provide curriculum data to Core layer
- Support installable content packs

**Content Pack Structure**:
```
pack-name/
  manifest.json
  lessons/
    grammar/
      lesson-1.json
      lesson-2.json
    vocabulary/
    listening/
    speaking/
    writing/
```

**Manifest Format**:
```json
{
  "id": "b1-core",
  "name": "B1 Core Grammar",
  "version": "1.0.0",
  "description": "Essential B1 grammar topics",
  "author": "English OS Team",
  "levels": ["B1"],
  "tracks": ["grammar", "vocabulary"],
  "lessonCount": 42,
  "minAppVersion": "1.0.0",
  "createdAt": "2026-01-01T00:00:00Z",
  "updatedAt": "2026-01-01T00:00:00Z"
}
```

**Rules**:
- Content is data, not code
- Packs are validated before import
- Lesson IDs must be stable across pack versions
- Progress references lesson IDs, not file paths

### V2.0 Content Pack (Extended)

V2.0 extends the content pack format with concepts and resources:

**Extended Pack Structure**:
```
pack-name/
  manifest.json          # Extended with conceptCount, resourceCount
  concepts.json          # Concept graph definitions
  lessons/
    grammar/
      lesson-1.json      # Now references conceptIds
  resources/
    youtube/
    articles/
    podcasts/
```

**Extended Manifest**:
```json
{
  "id": "b1-core",
  "name": "B1 Core Grammar",
  "version": "2.0.0",
  "description": "Essential B1 grammar with concept graph",
  "author": "English OS Team",
  "levels": ["B1"],
  "tracks": ["grammar", "vocabulary"],
  "lessonCount": 42,
  "conceptCount": 85,
  "resourceCount": 24,
  "minAppVersion": "2.0.0",
  "createdAt": "2026-01-01T00:00:00Z",
  "updatedAt": "2026-01-01T00:00:00Z",
  "hasConceptGraph": true
}
```

**Concepts File Format**:
```json
{
  "concepts": [
    {
      "id": "present-perfect",
      "name": "Present Perfect",
      "description": "Actions from past with present relevance",
      "level": "B1",
      "prerequisites": ["past-simple", "have-auxiliary"],
      "reinforces": ["present-perfect-continuous"],
      "contrastsWith": ["past-simple", "present-simple"]
    }
  ]
}
```

**Resource Format**:
```json
{
  "resources": [
    {
      "id": "yt-present-perfect-guide",
      "type": "youtube",
      "title": "Present Perfect Explained",
      "url": "https://youtube.com/watch?v=...",
      "duration": 480,
      "level": "B1",
      "conceptIds": ["present-perfect"],
      "tags": ["grammar", "visual"]
    }
  ]
}
```

## File Structure

```
english-os/
  src/
    cli.tsx                    # CLI entry point
    commands/                  # CLI command handlers
      index.ts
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
    tui/                       # Terminal UI components
      App.tsx
      theme.ts
      components/
        AppFrame.tsx
        SkillBar.tsx
        CommandBar.tsx
      screens/
        DashboardScreen.tsx
        LessonScreen.tsx
        StatsScreen.tsx
        ...
    core/                      # Business logic
      ai/                      # AI provider and prompts
      content/                 # Content pack management
      planner/                 # Daily plan generation
      progress/                # Scoring and progress
      review/                  # Review scheduling
      storage/                 # Data persistence
      schemas/                 # Zod schemas
    content/                   # Bundled content (optional)
      lessons/
      prompts/
  tests/                       # Test files
  docs/                        # Documentation
  package.json
  tsconfig.json
  vitest.config.ts
```

## Data Flow

### Starting a Lesson

1. CLI layer parses `eng lesson <id>` command
2. Command handler calls Core layer to load lesson
3. Core layer queries Content layer for lesson data
4. Core layer checks Storage layer for progress
5. Lesson data and progress combined into view model
6. Either: TUI layer renders LessonScreen, or CLI layer prints lesson text

### Completing an Exercise

1. TUI layer captures user answer
2. Calls Core layer to validate and record attempt
3. Core layer updates score via scoring module
4. Core layer calls Storage layer to persist progress
5. TUI layer displays result and next steps

### Daily Plan Generation

1. `eng start` command triggers plan generation
2. Core layer loads profile and progress from Storage
3. Planner module analyzes weak spots and due reviews
4. Content layer provides available lessons
5. Plan is constructed with required components
6. Plan displayed via TUI or CLI output

### AI Feedback Flow

1. User submits speaking transcript or writing
2. Core layer checks if AI is configured
3. If yes: Prompt builder creates structured prompt
4. AI provider sends request to configured endpoint
5. Response validated against Zod schema
6. Feedback stored in Storage layer
7. User-friendly summary displayed

### Concept-Based Planning (V2.0)

1. Adaptive Planner loads concept graph from Content Registry
2. Analyzes mastery gaps and forgetting risk per concept
3. Applies prerequisite constraints (no skipping)
4. Selects lessons that cover weak concepts
5. Schedules spaced repetition for due concepts
6. Optionally schedules related resources
7. Generates balanced daily plan

## Key Design Decisions

### Why Local JSON Storage?

- Simplicity - No database setup required
- Transparency - Users can inspect their data
- Portability - Easy to backup or migrate
- Speed - No network latency for reads

### Why Content Packs?

- Separates system engine from curriculum
- Allows community contributions
- Enables updates without code changes
- Supports different learning paths (developer English, academic, etc.)

### Why Ink for TUI?

- React-based - Familiar component model
- Testable - ink-testing-library for component tests
- Flexible - Can render conditionally based on terminal size
- Mature - Well-documented, actively maintained

### Why @ai-sdk/openai-compatible?

- Works with any OpenAI-compatible endpoint
- Type-safe responses
- Built-in streaming support
- Consistent API across providers

## Testing Architecture

Tests are organized to match the architecture:

- **Unit tests** - Core layer functions (scoring, planning, validation)
- **Component tests** - TUI components using ink-testing-library
- **Integration tests** - Command handlers with mocked storage
- **Smoke tests** - CLI commands using execa

See TESTING.md for detailed testing guide.

## Extension Points

The architecture supports extension in several ways:

1. **New Content Packs** - Add curriculum without code changes
2. **New AI Providers** - Swap provider implementation in `core/ai/`
3. **New Commands** - Add to `commands/` directory
4. **New Screens** - Add to `tui/screens/` directory
5. **Custom Storage** - Replace JSON with SQLite by implementing storage interface
6. **Concept Graph Extensions** - Add custom concept relationships per pack
7. **Resource Plugins** - Connect external content providers
8. **Analytics Exports** - Export learning data for external analysis

## Performance Considerations

- Content packs are loaded once and cached
- Skill scores calculated incrementally, not from scratch
- JSON files kept small by splitting by concern
- TUI renders only visible components
- AI calls are async and non-blocking

## Security Considerations

- API key stored only in environment variable
- No sensitive data in logs or output
- Content packs validated before loading
- User data stored outside repository
- No network calls except to configured AI endpoint
