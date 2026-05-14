export type CefrLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export type SkillTrack = 'grammar' | 'vocabulary' | 'listening' | 'speaking' | 'writing'

export interface Profile {
  id: string
  displayName: string
  nativeLanguage: 'ru'
  targetLanguage: 'en'
  currentLevel: CefrLevel
  skillLevels: Record<SkillTrack, CefrLevel>
  skillScores: Record<SkillTrack, number>
  dailyGoalMinutes: number
  createdAt: string
  updatedAt: string
}

export interface StudySession {
  id: string
  date: string
  durationMinutes: number
  tracks: SkillTrack[]
  lessonIds: string[]
  speakingMinutes: number
  writingWords: number
  mistakesCount: number
  outputDone: boolean
  notes?: string
  createdAt: string
}

export interface Progress {
  skillScores: Record<SkillTrack, number>
  completedTopics: string[]
  lessonChecklistState: Record<string, string[]>
  scoreEvents: Array<{
    id: string
    date: string
    skill: SkillTrack
    delta: number
    reason: string
    source: 'lesson' | 'practice' | 'speaking' | 'writing' | 'review' | 'manual-log'
  }>
}

export interface Mistake {
  id: string
  date: string
  track: SkillTrack
  level: CefrLevel
  topicId?: string
  original: string
  correction: string
  explanation: string
  patternTags: string[]
  severity: 'low' | 'medium' | 'high'
  resolved: boolean
}

export interface PlanTask {
  id: string
  type: 'review' | 'lesson' | 'output' | 'practice' | 'watch' | 'read'
  description: string
  track?: SkillTrack
  lessonId?: string
  resourceId?: string
  estimatedMinutes: number
  priority: 'high' | 'medium' | 'low'
  conceptIds?: string[]
  difficulty?: number
  reason?: string
}

export interface DailyPlan {
  date: string
  generated: string
  tasks: PlanTask[]
  estimatedMinutes: number
}

export interface LessonChecklistItem {
  id: string
  label: string
  required: boolean
}

/** Lesson example sentence */
export interface LessonExample {
  english: string
  note?: string
}

/** Lesson data used by TUI screens */
export interface Lesson {
  id: string
  title: string
  level: CefrLevel
  track: SkillTrack
  estimatedMinutes: number
  tags: string[]
  explanation: {
    english: string
    russianHint?: string
  }
  examples: LessonExample[]
  checklist: LessonChecklistItem[]
  productionTask?: {
    mode: 'speaking' | 'writing'
    prompt: string
    minWords?: number
    minSeconds?: number
  }
  packId?: string
}

/** App config used in Config/Terminal screens */
export interface AppConfig {
  dailyGoalMinutes: number
  uiLanguage: 'en' | 'ru' | 'en-ru-hints'
  ai: {
    enabled: boolean
    baseUrl: string
    model: string
  }
  dataDir: string
}

/** Persisted AI feedback entry */
export interface AIFeedbackEntry {
  type?: 'speaking' | 'writing'
  date?: string
  sessionId?: string
  prompt?: string
  text?: string
  feedback?: unknown
}

export interface MistakePattern {
  pattern: string
  count: number
  examples: string[]
}

export interface WeeklyStats {
  streak: number
  weeklyMinutes: number
  outputDaysThisWeek: number
  weeklySpeakingMinutes: number
  weeklyWritingWords: number
}
