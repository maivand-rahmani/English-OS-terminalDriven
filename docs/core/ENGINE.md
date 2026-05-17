# Core Engine Guide

> Last updated: 2026-05-17

This document is the compact reference for the shared English OS engine.

It replaces the need to keep separate high-level docs for scoring, content format, and AI provider setup.

## Scope

This guide covers:

- CLI and core responsibilities
- learner data and storage
- content-pack structure
- scoring rules
- AI integration shape

## Engine boundaries

The main behavior lives in:

- `src/commands/`
- `src/core/`

The TUI and future web app should reuse these product rules instead of inventing separate logic stacks.

## Learner data

Learner data is stored locally, typically under `~/.english-os/`.

Important files include:

- `profile.json`
- `progress.json`
- `sessions.json`
- `mistakes.json`
- `plan.json`
- `config.json`
- `ai-feedback.json`

## Content packs

A content pack is a directory with a `manifest.json` plus lesson files under track folders.

Typical shape:

```text
pack-name/
  manifest.json
  lessons/
    grammar/
    vocabulary/
    listening/
    speaking/
    writing/
```

At minimum, lesson data should clearly define:

- lesson id
- title
- CEFR level
- track
- explanation
- examples
- checklist
- exercises

Optional richer fields can include:

- production task
- concept references
- difficulty
- review hooks

## Scoring model

The engine keeps deterministic skill scores for:

- grammar
- vocabulary
- listening
- speaking
- writing

High-level rules:

- lesson completion raises the related skill
- exercise results affect skill score
- speaking and writing output carry more weight than passive study
- review completion gives a small cross-skill benefit
- mistakes can reduce score by severity
- scores are clamped to `0-100`

The system should stay explainable. Score changes should always have a visible reason.

## AI integration

AI is optional.

Current configuration uses:

- `ENGLISH_OS_API_KEY`
- `ENGLISH_OS_AI_BASE_URL`
- `ENGLISH_OS_AI_MODEL`

The provider layer lives in `src/core/ai/provider.ts` and follows an OpenAI-compatible shape through the Vercel AI SDK.

AI should support:

- speaking feedback
- writing feedback
- weekly review summaries
- optional validation or generation helpers

AI should not become the source of truth for learner progress or curriculum state.

## Practical commands

Useful commands for working with the engine:

```bash
eng config
eng content list
eng content validate <path>
eng content import <path>
eng stats
eng review
```

## If this guide grows again

Split only by stable boundaries:

- engine/data
- content authoring
- AI integration

Do not recreate many overlapping top-level docs for the same system.
