# Adaptive Master Pack Rules

This directory is the contract for the future all-level master pack.

It is intentionally content-light for now. Another authoring agent can use these rules to create the full pack without redesigning the schema or guessing the adaptive model.

## Goal

Build one installable pack covering:
- `A2`, `B1`, `B2`, `C1`, `C2`
- `grammar`, `vocabulary`, `listening`, `speaking`, `writing`

The pack must align with:
- [curriculum-blueprint.json](/Users/maivandrahmani/Desktop/english/src/core/content/data/curriculum-blueprint.json)
- [concepts.json](/Users/maivandrahmani/Desktop/english/src/core/content/data/concepts.json)
- [competencies.json](/Users/maivandrahmani/Desktop/english/src/core/content/data/competencies.json)

## Required Lesson Contract

Every lesson in the master pack must define:
- `id`
- `title`
- `level`
- `track`
- `estimatedMinutes`
- `concepts`
- `primaryCompetencyId`
- `cognitiveOperation`
- `contextDomain`
- `prerequisites`
- `explanation`
- `examples`
- `checklist`
- `exercises`

Additional rules:
- Each lesson must cover `1-3` concepts.
- Each lesson must have exactly `1` `primaryCompetencyId`.
- `primaryCompetencyId` must exist in `competencies.json`.
- Every concept in `concepts` must exist in `concepts.json`.
- `speaking` and `writing` lessons should include `productionTask`.
- `listening` lessons must include `inputComplexity`.

## Naming And Coverage Rules

- Lesson IDs should be kebab-case and begin with the CEFR level.
- Preferred pattern: `<level-lower>-<track>-<focus-slug>`
- Example: `b2-speaking-negotiate-disagreement`

Coverage minimums for the future full pack:
- Every concept in `concepts.json` must appear in at least one lesson.
- Every competency in `competencies.json` must appear in at least one lesson through `primaryCompetencyId`.
- Each level after `A2` must include spiral reinforcement: at least one lesson at that level should reuse one or more concepts from an earlier level.
- High-risk concepts should receive at least one reinforcement lesson with explicit error prevention in explanation, checklist, or exercises.

## Track-Specific Rules

`grammar`
- Focus on concept control in realistic communicative contexts.
- Avoid isolated rule-only lessons where possible.

`vocabulary`
- Prefer lexical sets plus communicative use, not word lists alone.
- Include collocations, register, or usage patterns where relevant.

`listening`
- Must set `inputComplexity` with:
  - `lexicalDensity`
  - `discourseComplexity`
  - `syntacticComplexity`
- Should also set:
  - `speechRateWpm`
  - `accent`
  - `noiseLevel`

`speaking`
- Must include `productionTask`.
- Should emphasize fluency, clarification, stance, or interaction strategy.

`writing`
- Must include `productionTask`.
- Should emphasize purpose, structure, cohesion, and register.

## Recommended Authoring Pattern

For each level:
1. Start from the concepts in the CEFR roadmap.
2. Group concepts under the appropriate competency family.
3. Choose one cognitive operation and one context domain for each lesson.
4. Add prerequisites that make pedagogical sense.
5. Add at least one exercise or explanation element that targets likely learner errors.

## Suggested Pack Layout

```text
master-pack/
  manifest.json
  README.md
  lessons/
    grammar/
    vocabulary/
    listening/
    speaking/
    writing/
  resources/
    article/
    youtube/
    podcast/
    transcript/
```

## Validation Checklist

Before import, run:

```bash
npm run dev -- content validate src/content/master-pack
npm run dev -- curriculum validate
```

The final authored pack should aim for:
- no missing concept links
- no missing competency links
- no uncovered concepts
- no uncovered competencies
- no spiral-gap warnings
