# V4 Checklist

## Goal
Make V4 the first truly usable version of English OS for real self-study.

The main problems to solve:
- practice should stop pretending every answer is correct
- plan should become the main actionable study flow
- lessons should feel guided, readable, and progress-aware
- TUI should reduce unnecessary navigation and clicks
- adaptive progress should update based on real validated work

---

## 1. Real Practice Validation

### Core Behavior
- [ ] Stop marking open-ended exercise answers as correct by default
- [ ] Replace per-answer instant "correct/incorrect" flow with full exercise-session evaluation
- [ ] Collect all answers inside one exercise session before final evaluation
- [ ] Evaluate deterministic tasks locally where possible
- [ ] Evaluate open-ended tasks only through AI or honest fallback states
- [ ] Update score/progress only after final evaluation is complete

### Result States
- [ ] Support per-item result states:
  - `correct`
  - `incorrect`
  - `partially_correct`
  - `needs_manual_review`

### Deterministic Validation
- [ ] Add strict local validation for:
  - `multiple-choice`
  - `fill-blank`
  - future `matching`
  - future `ordering`
- [ ] Keep accepted answer variants where relevant
- [ ] Return expected answer(s) and short explanation in local validation result

### AI Validation
- [ ] Batch all open-ended answers from one exercise/session into one AI request
- [ ] Require strict JSON response from AI
- [ ] Validate AI response with schema before using it
- [ ] Add safe fallback when AI returns invalid JSON
- [ ] Add safe fallback when AI is unavailable or disabled
- [ ] Never show fake "correct" for open-ended tasks without real evaluation

### AI Review Output
- [ ] Return per-item fields:
  - `status`
  - `userAnswer`
  - `expectedAnswers`
  - `shortExplanation`
  - `mistakeTags`
  - `suggestedCorrection`
- [ ] Return session summary:
  - number correct
  - number incorrect
  - recurring mistakes
  - recommended next focus

### Persistence And Progress
- [ ] Save exercise attempts in history
- [ ] Save evaluation results in history
- [ ] Track recurring error patterns from validated results
- [ ] Update `skillScores` only after real validation
- [ ] Update concept/competency mastery from validated results
- [ ] Update mistake registry from validated results

### TUI UX For Practice
- [ ] Make practice feel like one coherent session, not isolated prompts
- [ ] Show progress inside the current exercise session
- [ ] Show final review screen after completion
- [ ] Clearly separate:
  - learner answer
  - expected answer
  - why it was wrong/right
- [ ] Make fallback/manual-review states visually honest and understandable

---

## 2. Actionable Plan Page

### Plan Generation
- [ ] Generate plans only from content that actually exists for the user
- [ ] Prefer installed packs and real lessons over abstract placeholder tasks
- [ ] Use learner state to drive recommendation:
  - weakest skills
  - due review
  - unstable concepts
  - blocked competencies
  - underexposed contexts
- [ ] Avoid generating dead-end tasks with no concrete next action
- [ ] Ensure each plan task points to a specific target whenever possible

### Plan Task Contract
- [ ] Extend plan tasks with action metadata:
  - target screen
  - target mode
  - launch action
  - preview summary
  - action label
  - lesson/resource linkage
- [ ] Store "why this task was recommended"

### TUI Plan Interaction
- [ ] Make `Plan` screen fully selectable with arrows
- [ ] `Enter` on a plan item should open a task preview
- [ ] Task preview should show:
  - what this task is
  - why it is recommended
  - estimated time
  - what will open next
- [ ] From preview, allow launching:
  - lesson
  - practice
  - review
  - speaking
  - writing
  - resource
- [ ] Reduce the need to switch manually to Lessons/Review/other screens just to continue studying

### Task Types
- [ ] `lesson` tasks should open the correct lesson flow directly from preview
- [ ] `practice` tasks should launch a concrete practice session for the target lesson/track
- [ ] `review` tasks should open due mistake/concept review
- [ ] `output` tasks should launch a specific speaking or writing task
- [ ] `watch` / `read` tasks should open a specific resource, not a generic suggestion

---

## 3. Guided Lesson Experience

### Lesson Structure
- [ ] Move from static lesson detail screen to guided lesson flow
- [ ] Break lesson into meaningful steps:
  - explanation
  - examples
  - exercise block
  - production task
  - recap
- [ ] Show current step and lesson progress clearly

### Checklist Redesign
- [ ] Stop treating checklist as only manual toggles
- [ ] Add completion source per checklist item:
  - `auto`
  - `manual`
  - `hybrid`
- [ ] Auto-complete items when learner actually performs the relevant action
- [ ] Keep manual confirmation only for ambiguous or self-reported steps

### Auto-Completion Events
- [ ] Mark explanation step complete after user finishes reading/navigating it
- [ ] Mark examples step complete after examples are viewed
- [ ] Mark exercise step complete after exercise session is submitted
- [ ] Mark production step complete after speaking/writing task is completed
- [ ] Mark review/recap step complete after learner checks feedback

### TUI Lesson UX
- [ ] Improve readability of lesson detail content
- [ ] Create a clearer layout for:
  - explanation
  - examples
  - tasks
  - progress
  - next action
- [ ] Show recommended next step instead of leaving the user at a dead end
- [ ] Make lesson completion depend on meaningful required steps, not just toggled checkboxes

---

## 4. AI Review Infrastructure

### New Evaluation Schema
- [ ] Add a batch exercise review schema for AI responses
- [ ] Include:
  - session metadata
  - item-by-item evaluations
  - mistake categories
  - overall summary
  - recommended next focus

### Prompt Contract
- [ ] Define stable prompt contract for exercise evaluation
- [ ] Require JSON-only output
- [ ] Instruct AI to assess:
  - grammar accuracy
  - task completion
  - meaning preservation
  - naturalness
  - communicative success where relevant

### Reliability
- [ ] Handle malformed JSON safely
- [ ] Handle timeout/model errors safely
- [ ] Avoid corrupting progress when evaluation fails
- [ ] Surface AI failure honestly in the UI

---

## 5. Adaptive Progress And Learning State

### Progress Model
- [ ] Expand progress to store validated attempt history
- [ ] Track per-exercise evaluation outcomes
- [ ] Track recurring error tags
- [ ] Track confidence from validated attempts
- [ ] Track last validated performance by concept/competency

### Adaptive Updates
- [ ] Update concept mastery from validated exercises
- [ ] Update competency mastery from validated exercises
- [ ] Update error burden from repeated validated mistakes
- [ ] Update context exposure when learner works in a domain/context
- [ ] Connect lesson completion and practice results into one adaptive history

### Plan Feedback Loop
- [ ] Use recent validated practice results to influence the next generated plan
- [ ] Recommend follow-up review after repeated failure
- [ ] Recommend progression only after stable validated success
- [ ] Prefer reinforcement when learner is unstable on a concept

---

## 6. TUI Workflow Improvements

### Flow Quality
- [ ] Make `Plan` the main daily entry point
- [ ] Let a user study with minimal screen-hopping
- [ ] Keep keyboard flow simple and predictable
- [ ] Ensure `Enter` always moves the learner into the next meaningful step

### Navigation
- [ ] Support plan -> preview -> lesson/practice/review launch flow
- [ ] Support lesson -> exercise -> result -> next recommendation flow
- [ ] Support practice -> validated review -> follow-up recommendation flow
- [ ] Keep sidebar useful but secondary to the study flow

### Honesty And Clarity
- [ ] Never show fake success
- [ ] Always explain what happened after evaluation
- [ ] Always leave the user with a clear next action

---

## 7. Testing

### Practice Tests
- [ ] deterministic correct/incorrect validation
- [ ] open-ended fallback without AI
- [ ] AI batch response parsing
- [ ] invalid AI JSON handling
- [ ] mixed deterministic + AI sessions
- [ ] result rendering in TUI

### Plan Tests
- [ ] only installed content is used
- [ ] every actionable task resolves to a real target
- [ ] preview opens correctly
- [ ] launch from preview opens the right screen/mode
- [ ] no empty dead-end recommendations when content exists

### Lesson Tests
- [ ] guided step progression
- [ ] auto-completion rules
- [ ] hybrid manual confirmation
- [ ] required-step completion logic
- [ ] readable rendering with long lesson content

### Regression Tests
- [ ] CLI still works when AI is off
- [ ] old lessons still render safely
- [ ] navigation/focus does not regress
- [ ] progress files stay schema-valid

---

## 8. Success Criteria

- [ ] A learner can open `Plan` and start studying immediately
- [ ] A learner can complete practice without fake correctness
- [ ] A learner gets a real final review after exercises
- [ ] A learner can finish a lesson through guided steps
- [ ] Progress reflects validated learning, not just clicks
- [ ] The product feels trustworthy enough for daily self-study
