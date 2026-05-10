# TUI V3 — Design System & UI Rules

## 0. Philosophy

TUI V3 is not a CLI wrapper. It is a **terminal-native application interface** that behaves like a lightweight desktop app rendered in text form.

Core principles:

* ⚡ Clarity over decoration
* 🧠 Information density without chaos
* 🎯 One screen = one intent
* 🧩 Composability over duplication
* 🪶 Minimal visual noise, maximum signal

---

## 1. Layout System

### 1.1 Screen Structure (mandatory)

Every screen MUST follow this structure:

```
HEADER
CONTENT
CONTENT (optional second panel)
FOOTER
```

### 1.2 Sections

* Header: screen title + context info (level, date, mode)
* Content: main data visualization
* Footer: navigation + shortcuts

### 1.3 Panel Rules

* Maximum 2 vertical content panels per screen
* Nested panels allowed only inside content (not header/footer)
* No deep nesting beyond 2 levels

---

## 2. Spacing & Density

### 2.1 Spacing scale

Fixed scale only:

* 0 → no space
* 1 → tight (default)
* 2 → standard separation
* 3 → section break

No arbitrary spacing values allowed.

### 2.2 Density rules

* Terminal width < 80 → compact mode automatically
* Terminal width ≥ 100 → expanded layout allowed
* Never exceed 2 columns layout

---

## 3. Typography Rules

Ink Text usage:

| Style       | Usage                    |
| ----------- | ------------------------ |
| bold        | headers, section titles  |
| dimColor    | metadata, secondary info |
| color=cyan  | navigation, focus        |
| color=green | success, mastery         |
| color=red   | errors, weak points      |

Rules:

* No overuse of bold
* No more than 2 color accents per screen section
* Primary text must remain neutral (white/default)

---

## 4. Color System

Defined semantic palette:

* 🟢 success → mastery, completed states
* 🔴 error → weak concepts, mistakes
* 🟡 warning → attention needed
* 🔵 info → analytics, stats
* ⚪ primary → neutral content
* ⚫ secondary → metadata
* 🟣 focus → navigation / active state

Rules:

* Colors are semantic, not decorative
* Never assign colors arbitrarily

---

## 5. Component System

### 5.1 Required shared components

* ScreenFooter (mandatory everywhere)
* MasteryBar
* SkillBar (existing)
* ResourceCard
* TrendIndicator
* ConceptHeatmap

### 5.2 Component rules

* Components MUST be stateless unless explicitly required
* No side effects inside components
* No direct CLI calls inside UI components

---

## 6. Navigation System

### 6.1 Modes

* navigation mode (default)
* command mode (:)
* process mode (CLI running)

### 6.2 Rules

* Single-key navigation only (K, A, U, L, S, W, etc.)
* No multi-key combos
* No modal stacking
* Esc always returns to Dashboard

---

## 7. Screen Design Rules

Each screen MUST:

* Have a single primary purpose
* Show loading / empty / data states
* Never mix 3+ unrelated domains

### Forbidden patterns:

* Multiple dashboards in one screen
* Mixed analytics + editing UI
* Inline forms inside read-only screens

---

## 8. Data Visualization Rules

Allowed:

* Bars (SkillBar, MasteryBar)
* Lists
* Compact tables
* Simple grids (max 2 columns)

Not allowed:

* Charts (line, pie, complex graphs)
* Animations
* Overdecorated ASCII art

---

## 9. State & Performance

* No blocking renders
* Lazy-load heavy data via hooks
* Avoid recomputation in render loops
* Keep render functions pure

---

## 10. Empty State Design

Every screen MUST define empty state:

Format:

```
[Title]
Short explanation (1–2 lines)
Suggested action
```

Example:

```
No concepts found
Import a content pack to start learning
```

---

## 11. Footer Rules

Footer is ALWAYS visible and MUST include:

* Navigation shortcuts
* Command entry hint (:)
* Quit hint (Q)

Rules:

* Must be consistent across all screens
* Must be generated via ScreenFooter component
* No manual footer duplication allowed

---

## 12. Interaction Rules

* Arrow keys: list navigation
* Enter: select / drill-down
* Esc/B: back
* Q: quit
* : : command mode

No exceptions.

---

## 13. V3 Goal Alignment

This design system supports:

* TUI-first product experience
* High-density learning analytics
* Concept-driven learning UI
* Scalable screen architecture for future AI tutor features

---

## 14. Anti-Patterns (strict)

❌ No CLI-style output dumps
❌ No raw JSON rendering
❌ No inconsistent spacing
❌ No per-screen custom UI systems
❌ No duplicated layout logic

---

## 15. Final Rule

If something does not clearly improve:

* readability
* navigation speed
* or cognitive clarity

→ it does not belong in the UI.
