> Last updated: 2026-05-10

# Design Specification

## Design Goal

English OS 2.0 should feel like a serious terminal learning environment: calm, structured, responsive, and motivating through clarity rather than noise.

The terminal UI should make the learner feel:

- I know what to do today.
- I can see my progress.
- I can see what is weak.
- I have a clear next action.
- I am producing English, not just reading about it.

> **V2.0 Update**: The V1.0 design language (panels, colors, typography, navigation) is fully retained.
> V2.0 adds new screen types for concept graph visualization, content registry management,
> resource scheduling, and analytics dashboards. All V2.0 screens follow the same design principles.

## Product Personality

The voice should be:

- Clear.
- Direct.
- Encouraging.
- Practical.
- English-first.
- Friendly without being childish.

Use short phrases:

- "Today’s output is still missing."
- "Speaking is your weakest track this week."
- "Review these mistakes before starting a new lesson."
- "Good. You used Present Perfect correctly 4 times."

Avoid vague praise:

- "Amazing journey!"
- "You are unstoppable!"
- "Fantastic vibes!"

The app should sound like a focused coach.

## Language Rules

### Primary Interface

Use English for:

- Navigation.
- Commands.
- Screen titles.
- Stats.
- Lesson titles.
- Exercise prompts.
- Feedback summaries.

### Russian Hints

Use Russian for:

- Grammar hints.
- A2/B1 explanations.
- Contrastive mistakes.
- Onboarding notes.

Example:

```text
Rule
Use Present Perfect for life experience when the exact time is not important.

RU hint
Present Perfect часто говорит об опыте или результате сейчас. Если есть точное время
yesterday / last week / in 2020, чаще нужен Past Simple.
```

## Visual System

### Layout Philosophy

Use panels only when they clarify structure. Avoid nesting panels inside panels.

Preferred dashboard layout:

```text
English OS 2.0                                      Tue, May 5
Level B1  Streak 4 days  Output today: missing

┌─ Skills ───────────────────────┐  ┌─ Today ─────────────────────┐
│ Grammar     B1  ███████░░  72  │  │ 1. Present Perfect review    │
│ Vocabulary  B1  ██████░░░  63  │  │ 2. Work vocabulary recall    │
│ Listening   A2  ████░░░░░  41  │  │ 3. Speak: last project       │
│ Speaking    A2  ███░░░░░░  35  │  │ 4. Log your session          │
│ Writing     A2  ████░░░░░  44  │  │ Estimated: 95 minutes        │
└────────────────────────────────┘  └──────────────────────────────┘

┌─ Weak Spots ─────────────────────────────────────────────────────┐
│ Speaking: short answers, Past Simple vs Present Perfect           │
│ Next action: eng speak --topic last-project                       │
└───────────────────────────────────────────────────────────────────┘

[Enter] Start plan   [L] Lessons   [S] Speak   [W] Write   [Q] Quit
```

### Color Roles

Use color consistently:

- Green: completed, success, correct answers.
- Yellow: due review, warning, almost complete.
- Red: missed output, high-severity mistakes.
- Cyan: active focus, navigation, command names.
- Blue: informational labels.
- Gray: secondary metadata and hints.
- White: main content.

Do not make the interface mostly purple, mostly blue, or mostly one color.

### Typography In Terminal

Use terminal text hierarchy:

- Title: bold.
- Section names: bold or cyan.
- Secondary data: dim.
- Important command: cyan.
- Error: red.
- Success: green.
- Warning: yellow.

Avoid giant ASCII art after onboarding. It wastes learning space.

## Main Screens

### Dashboard

Purpose:

- Show current state.
- Show today’s plan.
- Show weak spots.
- Show next action.

Required elements:

- App name.
- Date.
- Current CEFR level.
- Streak.
- Output status for today.
- Skill bars.
- Today’s tasks.
- Due review count.
- Weakest skill.
- Command hints.

Empty state:

- If no profile exists, launch onboarding.
- If no sessions exist, show a first-session plan.

### Onboarding

Purpose:

- Create initial learner profile.
- Set daily study target.
- Explain AI setup.

Questions:

- Display name.
- Starting level estimate.
- Daily goal minutes.
- Preferred balance: English with Russian hints.

Do not ask too many questions. The learner should reach the dashboard quickly.

### Today Plan Screen

Purpose:

- Show the session structure.
- Let learner start tasks in order.

Required elements:

- Estimated total time.
- Task list.
- Skill tags.
- Output marker.
- Review marker.

Task states:

- Pending.
- Active.
- Done.
- Skipped.

Skipping output should be allowed but visibly marked as a problem in stats.

### Lesson Screen

Purpose:

- Teach one topic.
- Let learner complete checklist and practice.

Required elements:

- Lesson title.
- CEFR level.
- Skill track.
- Estimated minutes.
- Rule or explanation.
- Russian hint.
- Examples.
- Practice task.
- Checklist.
- Completion state.

Lesson screen should keep text wrapped. Long grammar explanations should be broken into sections.

### Practice Screen

Purpose:

- Run exercises.
- Give immediate feedback.
- Update progress.

Required elements:

- Prompt.
- Input area.
- Current question count.
- Correct/incorrect result.
- Explanation.
- Continue or exit option.

Feedback should be specific:

```text
Correct.
"I have visited London" works because the exact time is not important.
```

Incorrect feedback:

```text
Not quite.
Use Past Simple with "yesterday": "I visited London yesterday."
```

### Speaking Screen

Purpose:

- Make the learner speak aloud.
- Capture transcript.
- Get feedback.

Flow:

```text
Prompt
Tell me about your last project. Explain:
- what the project was
- what you built
- what was difficult
- what you learned

Target: 2 minutes
Press Enter when you are ready.
```

After timer:

```text
Paste or type what you said.
Finish with Ctrl+D or a submit action.
```

Feedback view:

```text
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
1. I have worked on it last month -> I worked on it last month.
2. We was building -> We were building.
3. It help me learn -> It helped me learn.

Next drill
Say 5 sentences about yesterday’s work using Past Simple.
```

### Writing Screen

Purpose:

- Produce written English.
- Get correction and reusable rules.

Writing tasks should be practical:

- Daily reflection.
- Project update.
- Short opinion.
- Message to teammate.
- Bug explanation.

Feedback view:

```text
Writing Feedback
CEFR estimate: B1

Corrected version
...

Main issues
- Article missing before singular countable noun.
- Past tense missing in finished actions.

Vocabulary upgrade
"make project" -> "build a project"
```

### Stats Screen

Purpose:

- Show progress and next action.

Required sections:

- Skill scores.
- CEFR per skill.
- Weekly minutes.
- Output days.
- Speaking minutes.
- Writing words.
- Completed topics.
- Weak topics.
- Recommended next action.

Stats must be explainable. If a score changed, show why.

Example:

```text
Speaking +3
Reason: completed 2-minute transcript and reviewed 3 corrections.
```

### Review Screen

Purpose:

- Repeat weak topics and mistakes.

Required sections:

- Due mistakes.
- Due lessons.
- Quick recall prompts.
- Weekly reflection.

Mistake card:

```text
Original
I have finished it yesterday.

Correction
I finished it yesterday.

Why
Use Past Simple with exact past time: yesterday.

[R] Remembered   [A] Again
```

### Content Packs Screen

Purpose:

- Show installed lesson/resource packs.
- Help the learner add content after v1.0.
- Make empty libraries understandable instead of broken.

Required sections:

- Installed packs.
- Pack version.
- Levels covered.
- Tracks covered.
- Lesson count.
- Resource count.
- Validation status.
- Import command hint.

Empty state:

```text
No lesson packs installed yet.

English OS is ready. Add a content pack to start lessons:
eng content validate ./packs/b1-core
eng content import ./packs/b1-core
```

### Concept Graph Screen (V2.0)

Purpose:
- Visualize concept relationships and prerequisites
- Show concept mastery levels
- Identify learning bottlenecks

Required elements:
- Concept nodes with mastery heat colors
- Prerequisite edges
- Reinforcement connections
- Progress toward next level
- Recommended concept focus

### Resource Library Screen (V2.0)

Purpose:
- Browse and schedule external learning resources
- Track resource completion

Required elements:
- Resource list by type (video, article, podcast, etc.)
- CEFR level filters
- Concept tags
- Completion status
- Schedule into daily plan

### Analytics Dashboard (V2.0)

Purpose:
- Show long-term learning trends
- Identify retention patterns

Required elements:
- Concept mastery heatmap
- Forgetting curve visualization
- Weekly/monthly trend charts
- Curriculum coverage gaps
- Time-to-mastery estimates

## Command Output Design

Direct commands should be beautiful but not full-screen.

### `eng start`

Example:

```text
Today’s Plan

Level: B1
Weakest track: Speaking
Estimated time: 95 min

1. Grammar      Present Perfect review      20 min
2. Vocabulary   Work verbs recall           15 min
3. Speaking     Last project monologue      25 min
4. Review       3 mistakes due              15 min
5. Log          Save session                5 min

Output required today: speaking
Next: eng lesson b1-present-perfect
```

### `eng stats`

Example:

```text
Progress

Grammar      B1  72  ███████░░░
Vocabulary   B1  63  ██████░░░░
Listening    A2  41  ████░░░░░░
Speaking     A2  35  ███░░░░░░░
Writing      A2  44  ████░░░░░░

This week
Minutes: 310
Output days: 3/7
Speaking: 18 min
Writing: 420 words

Weak spot
Present Perfect vs Past Simple in speaking.

Next
eng speak --topic last-project
```

### `eng content list`

Example:

```text
Content Packs

No packs installed.

Next
eng content validate ./packs/b1-core
eng content import ./packs/b1-core
```

With packs:

```text
Content Packs

b1-core        v1.0.0   B1      grammar,vocabulary,speaking   42 lessons
dev-english    v1.0.0   B1-B2   vocabulary,speaking,writing   28 lessons

Next
eng lesson b1-present-perfect
```

### `eng content validate <path>`

Example:

```text
Validating content pack

Path: ./packs/b1-core
Result: valid

Lessons: 42
Resources: 18
Levels: B1
Tracks: grammar, vocabulary, speaking, writing
```

## Navigation

TUI keyboard rules:

- `q`: quit.
- `esc`: back.
- `enter`: select or continue.
- `tab`: next focus.
- `shift+tab`: previous focus if supported.
- Arrow keys: move through lists.
- Letter shortcuts only for major actions.

Always show available shortcuts at the bottom of the screen.

## Responsive Terminal Behavior

The app should support:

- 80 columns.
- 100 columns.
- Wide terminals.

At narrow width:

- Stack panels vertically.
- Shorten labels.
- Hide secondary metadata first.
- Keep commands visible.
- Wrap lesson text.

Never allow:

- Overlapping text.
- Broken skill bars.
- Checklist labels that destroy layout.
- Long AI feedback spilling horizontally.

## Components

### AppFrame

Responsible for:

- Header.
- Main content area.
- Footer command hints.
- Consistent padding.

### SkillBar

Inputs:

- Skill name.
- CEFR level.
- Score.
- Width.
- Status.

Rules:

- Clamp score 0-100.
- Use fixed bar width.
- Use color based on score.

### Checklist

Inputs:

- Items.
- Completion state.
- Focused item.

Rules:

- Required items should be visually clear.
- Completed items use green.
- Incomplete required items use normal text, not red unless overdue.

### LessonCard

Use for lesson summary lists only. Do not wrap every paragraph in a card.

### Timer

Used in speaking mode.

Rules:

- Show target time.
- Show elapsed time.
- Do not beep by default.
- Allow manual finish.

## AI Feedback Design

AI feedback must be concise on screen. Store full detail locally, but show the learner the most useful parts first.

Priority order:

1. Main score or estimate.
2. One strong point.
3. Top mistakes.
4. Corrected examples.
5. Next drill.

Avoid dumping long model responses into the terminal.

## Empty And Error States

### Missing API Key

Message:

```text
AI feedback is not configured.

Set ENGLISH_OS_API_KEY to enable speaking and writing analysis.
Your session can still be saved.
```

### Unknown Lesson

Message:

```text
Lesson not found: b1-present-perfectt

Did you mean?
- b1-present-perfect
- b1-past-simple
- b2-project-explanation
```

### Corrupted Data File

Message:

```text
Progress data could not be read.
A backup was created, and a fresh progress file was initialized.

Backup:
~/.english-os/progress.json.bak-2026-05-05
```

### No Concept Data (V2.0)
Message:
Concept graph is empty. Import a content pack with concept definitions to see relationships.

### Registry Integrity Error (V2.0)
Message:
Content registry data is corrupted. Running reindex... This may take a moment.

## Accessibility

Terminal accessibility basics:

- Do not rely on color alone.
- Use text labels with bars and statuses.
- Keep focus visible.
- Avoid flickering animations.
- Avoid excessive spinners.
- Support non-interactive command output.

## Design Acceptance Criteria

The design is acceptable when:

- A new user understands what to do in under one minute.
- Dashboard shows all five skills.
- Today’s plan always has an output task.
- Weak spots are visible.
- AI feedback is useful without being overwhelming.
- Direct commands are readable outside the TUI.
- Narrow terminal output remains usable.
- The app feels like a real learning system, not a collection of scripts.
