# Scoring System

This document explains how English OS calculates skill scores, tracks progress, and maps scores to CEFR levels. The scoring system is deterministic and transparent. You can always see why your score changed.

> **V2.0 Update**: V2.0 adds concept-level mastery tracking, confidence scores, 
> forgetting risk prediction, and an SM-2 style spaced repetition engine.
> V1.0 skill scoring (0-100 per track) is fully retained and supplemented by concept mastery.

## Skill Score Model

Each of the five skills has a score from 0 to 100:

- **Grammar** - Structural accuracy and usage
- **Vocabulary** - Active recall and correct use
- **Listening** - Comprehension and segmentation
- **Speaking** - Fluency, clarity, and production
- **Writing** - Written production accuracy

Scores are independent. You can have different scores and CEFR levels for each skill.

## Score Ranges and CEFR Mapping

Scores map to CEFR levels as follows:

| Score Range | CEFR Level | Description |
|-------------|------------|-------------|
| 0-19 | - | Beginner (pre-A2) |
| 20-39 | A2 | Elementary |
| 40-59 | B1 | Threshold/Intermediate |
| 60-79 | B2 | Upper-Intermediate |
| 80-94 | C1 | Advanced |
| 95-100 | C2 | Proficiency/Mastery |

### Score Thresholds

The exact thresholds are:

- A2 threshold: 20 points
- B1 threshold: 40 points
- B2 threshold: 60 points
- C1 threshold: 80 points
- C2 threshold: 95 points

## Score Events

Every score change is recorded as a score event:

```typescript
interface ScoreEvent {
  id: string           // Unique identifier
  date: string         // ISO timestamp
  skill: SkillTrack    // Which skill changed
  delta: number        // Change amount (positive or negative)
  reason: string       // Human-readable explanation
  source: 'lesson' | 'practice' | 'speaking' | 'writing' | 'review' | 'manual-log'
}
```

You can see your score history in the stats view. Each event explains why the score changed.

## Score Calculation Rules

### Lesson Completion

When you complete a lesson:

- **Points**: +3 to the relevant skill
- **Reason**: "Lesson completed: {lesson-id}"
- **Source**: `lesson`

Example:
```
Grammar +3
Reason: Lesson completed: b1-present-perfect
```

### Exercise Attempts

When you complete an exercise:

| Result | Points | Reason |
|--------|--------|--------|
| Correct | +2 | "Correct exercise answer" |
| Incorrect | -1 | "Incorrect exercise answer" |

- **Source**: `practice`

Small penalties for mistakes prevent gaming the system with random guesses while keeping the impact fair.

### Output Completion

Speaking and writing output carries more weight than passive study:

- **Points**: +5 to the relevant skill
- **Reason**: "{speaking/writing} output completed"
- **Source**: `speaking` or `writing`

This reflects the principle that producing English matters more than just reading about it.

### Review Completion

When you complete a review session:

- **Points**: +2 per mistake resolved
- **Applies to**: All five skills
- **Reason**: "Review completed: {N} mistakes resolved"
- **Source**: `review`

Review benefits your overall English ability, so all skills get a small boost.

### Mistake Penalties

New mistakes reduce your score based on severity:

| Severity | Points | Description |
|----------|--------|-------------|
| Low | -1 | Minor error, easily fixed |
| Medium | -2 | Noticeable pattern error |
| High | -3 | Serious or repeated error |

- **Source**: `manual-log`

Mistakes are tracked separately from exercises. A mistake logged during speaking practice can affect your score.

### Score Boundaries

Scores are always clamped to 0-100:

```typescript
function applyDelta(score: number, delta: number): number {
  const raw = score + delta
  if (raw < 0) return 0
  if (raw > 100) return 100
  return raw
}
```

You cannot go below 0 or above 100.

## Initial Scores

New learners start with conservative defaults:

```json
{
  "grammar": 10,
  "vocabulary": 10,
  "listening": 5,
  "speaking": 5,
  "writing": 5
}
```

These defaults assume minimal prior study. The app does not pretend you are advanced before evidence exists.

## V2.0 Concept Mastery

V2.0 introduces concept-level mastery tracking. Each concept has:

```json
{
  "concept": "grammar/verb-tense/present-perfect",
  "mastery": 0.74,
  "confidence": 0.62,
  "forgettingRisk": 0.48,
  "lastReviewed": "2026-05-01T10:30:00Z",
  "reviewCount": 5,
  "successCount": 4,
  "failCount": 1
}
```

### Mastery Score (0.0-1.0)

Mastery represents the estimated knowledge level:
- 0.0-0.3: New/struggling
- 0.3-0.6: Developing
- 0.6-0.8: Competent
- 0.8-0.95: Proficient
- 0.95-1.0: Mastered

Mastery is calculated from: exercise accuracy, review performance, output quality, and time since last practice.

### Confidence Score (0.0-1.0)

Confidence measures how reliable the mastery estimate is:
- Low confidence (0.0-0.3): Not enough data points
- Medium (0.3-0.7): Some evidence
- High (0.7-1.0): Strong evidence across multiple contexts

### Forgetting Risk (0.0-1.0)

Forgetting risk predicts how likely the learner is to forget:
- < 0.3: Low risk, recently reviewed
- 0.3-0.6: Medium risk, due for review
- > 0.6: High risk, needs immediate review

Forgetting risk increases based on: days since last review, number of previous failures, concept difficulty, and learner's overall retention trend.

## V2.0 Spaced Repetition Engine

V2.0 replaces fixed review intervals with an SM-2 inspired algorithm:

### Review Workflow

1. A concept is due for review
2. Learner is prompted to recall or apply the concept
3. Quality of recall is scored (0-5):
   - 5: Perfect recall, instant response
   - 4: Correct after some hesitation
   - 3: Correct with difficulty
   - 2: Incorrect but remembered after seeing answer
   - 1: Incorrect but familiar
   - 0: Complete forget

### Interval Calculation

```typescript
function calculateNextInterval(repetitions: number, quality: number, easeFactor: number): {
  interval: number,    // Days until next review
  easeFactor: number,  // Updated ease factor
  repetitions: number  // Updated repetition count
} {
  if (quality < 3) {
    // Reset: concept needs reteaching
    return { interval: 1, easeFactor: Math.max(1.3, easeFactor - 0.2), repetitions: 0 }
  }
  
  if (repetitions === 0) {
    return { interval: 1, easeFactor, repetitions: 1 }
  }
  if (repetitions === 1) {
    return { interval: 6, easeFactor, repetitions: 2 }
  }
  
  const newEaseFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
  const interval = Math.round(6 * Math.pow(newEaseFactor / 100, repetitions - 1))
  
  return { interval, easeFactor: newEaseFactor, repetitions: repetitions + 1 }
}
```

### Review Queue Prioritization

Review items are prioritized by:
1. Forgetting risk (highest first)
2. Due date (overdue items first)
3. Concept prerequisites (foundational concepts first)
4. Learner's available time

For complete details, see the Concept Graph and Adaptive Planner documentation.

## V2.0 Mastery vs V1.0 Skill Scores

V1.0 and V2.0 scoring coexist:

| Dimension | V1.0 | V2.0 |
|-----------|------|------|
| Granularity | 5 skill tracks | Per-concept |
| Range | 0-100 | 0.0-1.0 |
| Changes | +1 to +5 per action | Gradual Bayesian update |
| Purpose | Quick progress signal | Precision mastery model |
| Display | Skill bars, CEFR levels | Heatmap, mastery graph |

V1.0 scores remain the primary user-facing progress indicator.
V2.0 mastery powers the adaptive planner and spaced repetition.

## Topic Completion

A topic is considered complete when:

1. All required checklist items are done
2. Minimum exercise attempts are completed
3. Minimum accuracy threshold is reached (where applicable)
4. At least one production use for output-heavy topics

### Completion Thresholds by Track

**Grammar lessons**:
- 80% accuracy on local drills
- One free sentence written or spoken

**Vocabulary sets**:
- 80% active recall
- Five sentences across time (not all at once)

**Speaking topics**:
- Transcript submitted
- Feedback reviewed

**Writing topics**:
- Writing submitted
- Corrections reviewed

## Weak Spot Detection

The system identifies weak spots to guide your study:

### Skill-Based Weak Spots

Your weakest skill is simply the one with the lowest score. Daily plans prioritize this skill.

### Topic-Based Weak Spots

Topics are flagged as weak when:
- Multiple exercise attempts failed
- Mistakes logged with this topic tag
- Low accuracy in related drills

### Pattern-Based Weak Spots

Mistake patterns are tracked via tags. Common patterns become focus areas:

```typescript
interface Mistake {
  patternTags: string[]  // e.g., ["past-simple", "present-perfect", "confusion"]
}
```

When multiple mistakes share a tag, that pattern is shown as a weak spot.

## Progress Tracking Levels

Progress is tracked at multiple levels:

### Overall Profile

Your learner profile includes:
- Display name
- Current overall CEFR level
- Skill levels (per-track CEFR)
- Skill scores (0-100 per track)
- Daily goal minutes

### Topic-Level Progress

Each topic tracks:
- Completion status
- Checklist items completed
- Exercise attempts and accuracy
- Last studied date

### Session-Level Progress

Each study session records:
- Date and duration
- Skills practiced
- Lessons completed
- Speaking minutes
- Writing words
- Mistakes count
- Whether output was done

### Mistake Tracking

Mistakes are tracked with:
- Original text
- Correction
- Explanation
- Pattern tags
- Severity
- Resolved status
- Date logged

## Score Stability

Scores do not jump wildly after one session. The system uses small increments:

- Most single activities change scores by 1-5 points
- Output tasks matter more (+5) than exercises (+2)
- Mistakes have small penalties (-1 to -3)
- Reviews provide gradual improvement (+2 per mistake)

This design rewards consistency over cramming.

## Score Transparency

You can always see:
- Current score for each skill
- CEFR level per skill
- Recent score events with reasons
- Weak spots and why they are flagged
- Recommended next actions based on scores

Run `eng stats` to see a full progress report with explanations.

## Score Recovery

If you make mistakes, recovery is straightforward:

1. Review the mistakes (`eng review`)
2. Practice the weak patterns
3. Complete new lessons correctly
4. Produce output to gain larger point awards

Scores trend upward with consistent, varied practice.

## Examples

### Example 1: Daily Session

You complete a B1 grammar lesson:
- Grammar +3 (lesson completion)
- You do 5 exercises, 4 correct, 1 wrong
- Grammar +8 (4 correct x +2), -1 (1 wrong x -1) = +7
- You write a paragraph
- Writing +5 (output completion)

**Total changes**: Grammar +10, Writing +5

### Example 2: Review Session

You review 3 mistakes from last week:
- All skills +6 (3 mistakes x +2 points)
- You mark 2 mistakes as resolved
- Those mistakes stop appearing in reviews

**Total changes**: All skills +6

### Example 3: Speaking Practice

You complete a speaking task:
- Speaking +5 (output completion)
- AI feedback reveals 2 grammar mistakes
- Grammar -2 (medium severity x 2)

**Total changes**: Speaking +5, Grammar -2

## Implementation Notes

The scoring system is implemented in `src/core/progress/scoring.ts`:

```typescript
// Key functions
applyDelta(score, delta)              // Clamp to 0-100
createScoreEvent(skill, delta, reason, source)  // Create event
recordScoreEvent(progress, event)     // Apply to progress
recordLessonCompletion(progress, lessonId, track)
recordExerciseAttempt(progress, correct, track)
recordOutputCompletion(progress, track, type)
recordReviewCompletion(progress, mistakesResolved)
applyMistakePenalty(progress, track, severity)
```

All scoring functions are pure and testable. They take the current progress state and return a new state with changes applied.
