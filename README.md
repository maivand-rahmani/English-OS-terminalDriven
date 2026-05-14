# English OS 2.0

A terminal-driven English learning system for focused daily practice. English OS helps you build real skills through structured lessons, consistent output, and progress tracking. It works entirely in your terminal, keeps your data local, and respects your time.

## What English OS Does

English OS teaches through five independent CEFR-aligned tracks:

- **Grammar** - Structures, usage, and contrastive mistakes
- **Vocabulary** - Active vocabulary, collocations, and phrases
- **Listening** - Comprehension, segmentation, and gist understanding
- **Speaking** - Monologues, roleplays, fluency, and self-correction
- **Writing** - Daily diary, work updates, opinions, and professional messages

You progress from A2 to C2 through concrete topics, checklists, practice evidence, logs, mistake tracking, AI feedback, and weekly reviews.

## Development Status

- **V1.0: Complete ✓** — The full system engine (CLI, TUI, storage, scoring, AI, content packs, review loops) is implemented and tested.
- **V2.0: Active Development** — Transforming into a concept-driven adaptive learning platform with content registry, concept graph, curriculum production, adaptive planning, AI validation, resource system, and analytics.
- **Current TUI Baseline** — The shipped terminal app lives in `apps/tui-app/` and consumes the reusable UI framework from the npm package `@maivandrahmani/englishos-tui-framework`.

See [docs/development_docs/CHECKLIST.md](docs/development_docs/CHECKLIST.md) for the full development tracker.
See [docs/dev/ARCHITECTURE.md](docs/dev/ARCHITECTURE.md) and [docs/dev/TESTING.md](docs/dev/TESTING.md) for the active developer workflow.

## Installation

### Prerequisites

- Node.js 18 or higher
- npm or compatible package manager

### Install From Source

```bash
# Clone the repository
git clone <repository-url>
cd english-os

# Install dependencies
npm install

# Build the TypeScript project
npm run build

# The CLI is now available
./dist/cli.js --help
```

### Link Globally (Optional)

To use the `eng` command from anywhere:

```bash
# Link the package globally
npm link

# Now you can use eng anywhere
eng --help
```

Or use without linking:

```bash
# Run directly from the project directory
npm run dev -- --help
```

## API Key Setup

English OS uses AI for speaking and writing feedback. This is optional. The app works fully without an API key.

### Setting Up AI Feedback

1. Get an API key from your AI provider
2. Set the environment variable:

```bash
# Add to your shell profile (~/.bashrc, ~/.zshrc, etc.)
export ENGLISH_OS_API_KEY="your-api-key-here"

# Optional: Customize the base URL
export ENGLISH_OS_AI_BASE_URL="https://opencode.ai/zen/go/v1"

# Optional: Use a different model
export ENGLISH_OS_AI_MODEL="deepseek-v4-flash"
```

### Default Configuration

If you only set `ENGLISH_OS_API_KEY`, these defaults apply:

- **Base URL**: `https://opencode.ai/zen/go/v1`
- **Model**: `deepseek-v4-flash`

### Verify AI Setup

```bash
eng config
```

This shows whether AI is configured and which model is in use.

## CLI Commands

### Launch the Dashboard

```bash
eng
```

Opens the full-screen terminal UI showing:
- Current CEFR level and streak
- Skill bars for all five tracks
- Today's learning plan
- Weak spots and next actions
- Embedded command entry via `:`

For a dedicated app-style terminal window on macOS during development:

```bash
npm run app
```

### Create or View Today's Plan

```bash
eng start
```

Generates a daily plan including:
- Grammar task
- Vocabulary task
- Listening task
- Speaking or writing output task
- Review task
- Estimated total time

### Open a Lesson

```bash
eng lesson <lesson-id>

# Examples
eng lesson b1-present-perfect
eng lesson a2-daily-routines-vocabulary
```

Displays:
- Lesson title and CEFR level
- Explanation with optional Russian hints
- Examples
- Practice exercises
- Completion checklist

### Practice a Skill

```bash
eng practice [track]

# Examples
eng practice grammar
eng practice speaking
eng practice
# Without a track, uses your weakest skill
```

Starts practice mode with drills appropriate for your level.

### Speaking Practice

```bash
eng speak
```

1. Presents a speaking prompt based on your level
2. Starts a timer
3. You speak aloud
4. Type or paste your transcript
5. AI provides feedback (if configured)

### Writing Practice

```bash
eng write
```

1. Presents a writing task
2. You write your response
3. AI provides corrections and suggestions (if configured)

### Log a Session

```bash
eng log
```

Records a manual study session with:
- Minutes studied
- Tracks practiced
- Topics covered
- Speaking minutes
- Writing words
- Mistakes noticed
- Notes

### View Progress

```bash
eng stats
```

Shows:
- Skill scores (0-100) for each track
- CEFR level per skill
- Weekly study minutes
- Output days this week
- Top weak topics
- Recommended next action

### Review Mode

```bash
eng review
```

Runs review mode for:
- Due mistakes
- Due topics
- Quick recall prompts
- Weekly reflection

### Configuration

```bash
eng config
```

View and update settings:
- Daily goal minutes
- AI enabled or disabled
- Base URL and model
- Data directory location

### Content Pack Management

List installed content packs:

```bash
eng content list
```

Validate a content pack before importing:

```bash
eng content validate <path>

# Example
eng content validate ./packs/b1-core
```

Import a content pack:

```bash
eng content import <path>

# Example
eng content import ./packs/b1-core
```

Show information about a pack:

```bash
eng content info <pack-id>

# Example
eng content info b1-core
```

### Get Help

```bash
eng --help
eng <command> --help

# Examples
eng lesson --help
eng content --help
```

## Offline Mode

English OS works fully offline. AI features require an API key, but all core learning features function without it.

### What Works Offline

- All lessons and exercises
- Progress tracking and stats
- Checklist completion
- Speaking and writing modes (without AI feedback)
- Daily plans
- Review mode
- Mistake logging
- Session logging

### What Requires an API Key

- AI feedback on speaking transcripts
- AI corrections on writing
- AI-generated weekly reviews

### Working Offline

If you start a session without an API key configured:

1. The app shows a brief message: "AI feedback not configured"
2. You can complete all activities normally
3. Your work is saved locally
4. If you add an API key later, future sessions get AI feedback

This design keeps you learning even without internet access or API credits.

## Content Pack Import Workflow

English OS uses content packs for lessons. Packs are directories containing a `manifest.json` and a `lessons/` folder.

### Step 1: Obtain a Content Pack

Content packs can be:
- Downloaded from the project repository
- Created by the community
- Built yourself (see Content Format documentation)

### Step 2: Validate the Pack

Always validate before importing:

```bash
eng content validate ./path/to/pack
```

This checks:
- Manifest structure
- Lesson schema compliance
- ID uniqueness
- Required fields

### Step 3: Import the Pack

```bash
eng content import ./path/to/pack
```

The pack is copied to your local content library. Your progress references stable lesson IDs, so pack updates will not erase your progress.

### Step 4: List Installed Packs

```bash
eng content list
```

Shows all installed packs with:
- Pack name and version
- CEFR levels covered
- Tracks included
- Lesson counts

### Step 5: Start Learning

```bash
eng lesson <lesson-id-from-pack>
```

### Example Workflow

```bash
# Download a pack (example paths)
cd ~/Downloads
unzip b1-core-pack.zip

# Validate before importing
eng content validate ./b1-core

# Import if valid
eng content import ./b1-core

# Verify installation
eng content list

# Start a lesson
eng lesson b1-present-perfect
```

## Data Storage

All your data is stored locally in:

```
~/.english-os/
  profile.json      # Your learner profile
  progress.json     # Progress and scores
  sessions.json     # Study session history
  mistakes.json     # Recorded mistakes
  reviews.json      # Review history
  ai-feedback.json  # AI feedback history
  config.json       # App configuration
  content/          # Imported content packs
```

The app creates this directory on first run. Your data never leaves your machine unless you choose to share it.

## Development Scripts

When working with the source code:

```bash
# Run in development mode
npm run dev

# Open the TUI in a dedicated terminal window (macOS helper)
npm run app

# Build the project
npm run build

# Run tests
npm test

# Run type checker
npm run typecheck

# Lint code
npm run lint

# Format code
npm run format
```

## CEFR Levels

English OS supports five CEFR levels:

- **A2** - Elementary (can communicate in simple routine tasks)
- **B1** - Threshold (can deal with most situations while traveling)
- **B2** - Vantage (can interact with native speakers fluently)
- **C1** - Advanced (can use language flexibly for social, academic, professional purposes)
- **C2** - Mastery (can express oneself spontaneously, very fluently, precisely)

Each skill track progresses independently. You can be B1 in grammar and A2 in speaking.

## Getting Started

1. Install the app (see Installation section)
2. Optionally set up an API key for AI feedback
3. Import a content pack:
   ```bash
   eng content validate ./packs/b1-core
   eng content import ./packs/b1-core
   ```
4. Launch the dashboard:
   ```bash
   eng
   ```
5. Start your first session:
   ```bash
   eng start
   ```

## Tips for Effective Use

- **Study daily** - Even 20 minutes is better than occasional long sessions
- **Complete the output task** - Every plan includes speaking or writing. This is where real learning happens.
- **Review mistakes regularly** - Use `eng review` to reinforce weak areas
- **Track your stats** - Run `eng stats` weekly to see progress
- **Stay offline when needed** - The app works fully without AI or internet

## Support

For issues, feature requests, or contributions, see the project repository.

## License

See LICENSE file in the project root.
