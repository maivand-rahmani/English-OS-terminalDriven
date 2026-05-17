> Last updated: 2026-05-17

# English OS 2.0 Agent Guide

## Purpose

English OS 2.0 is an English learning system built on a local CLI/core engine. Its current terminal UI is documented as a beta prototype, and the next primary product direction is the web app.

Version 1.0 delivered the full learning system engine — complete and verified. Version 2.0 is now in active development: transforming the engine into a concept-driven, adaptive, curriculum-rich educational operating system.

The product teaches through five independent CEFR-aligned tracks:

- Grammar
- Vocabulary
- Listening
- Speaking
- Writing

The learner progresses from A2 to C2 through concrete topics, checklists, practice evidence, logs, mistakes, AI feedback, and weekly reviews. The terminal experience remains an important prototype and engine surface, but it is no longer the only intended product experience.

## Product Promise

The app helps the learner study English in a clear daily rhythm:

1. Open the learning app surface.
2. See today's plan.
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

## Core Principles

### Engine First

Everything important should continue to work through the local engine and CLI.

The project currently supports:

- Direct commands such as `eng start`, `eng lesson <lesson-id>`, `eng speak`, `eng log`, and `eng stats`
- A full-screen interactive TUI when running `eng`, documented as beta and not production-ready

The planned web app should reuse the same product rules and learning model instead of replacing them with a separate logic stack.

### Local First

The learner's history, progress, mistakes, and settings must live locally. AI is a coach and evaluator, not the source of truth.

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

Avoid turning the app into a Russian-language course. The product should gently push the learner into English.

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

The app should respect the learner's time. It should feel like a serious tool, not a toy.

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

## Style Requirements

The current TUI should feel like a calm terminal dashboard, not a noisy game. Future web work should preserve the same clarity and seriousness.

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

## Development Rules For Future Agents

When implementing this project:

- Keep the CLI/core engine local-first and reusable.
- Preserve local-first behavior.
- Do not require AI for core flows.
- Keep curriculum data structured and validated.
- Make every command useful in non-interactive mode.
- Treat the TUI as a documented beta frontend, not the main long-term product surface.
- Make the TUI readable in small terminals when touching it.
- Add tests for scoring and storage before adding complex features.
- Treat AI output as untrusted input and validate it.
- Never store API keys in project files.
- Keep user data outside the repository by default.
- Use context-mode strictly for ALL commands that may produce large output. Only use Bash for file mutations (`mkdir`, `mv`, `cp`, `rm`, `touch`), git writes (`add`, `commit`, `push`, `checkout`), navigation (`cd`, `pwd`), package management (`npm install`), and simple echo output. For test runs, git reads (`log`, `diff`), build output, CLI commands, API calls, data inspection, and any command where output may exceed 20 lines — use `ctx_execute`, `ctx_execute_file`, or `ctx_fetch_and_index` instead. Every KB of unnecessary context reduces response quality and speed.
