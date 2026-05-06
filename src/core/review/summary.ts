import type { StudySession, Mistake, Progress } from '../schemas/progress.js'
import type { WeeklyReviewSummary } from './schema.js'
import {
  getOutputDaysThisWeek,
  getWeeklySpeakingMinutes,
  getWeeklyWritingWords,
  getTopWeakTopics,
} from '../stats/metrics.js'
import { findWeakSpots } from '../progress/weakSpots.js'


export interface WeeklySummaryInput {
  sessions: StudySession[]
  mistakes: Mistake[]
  progress: Progress
}

/**
 * Generate a weekly review summary from learner data.
 */
export function generateWeeklySummary(input: WeeklySummaryInput): WeeklyReviewSummary {
  const { sessions, mistakes, progress } = input
  const weakSpots = findWeakSpots(progress.skillScores)
  const topPatterns = getTopWeakTopics(mistakes, 3)

  const recommendations: string[] = []

  if (weakSpots.length > 0) {
    const weakest = weakSpots[0]
    recommendations.push(`Focus on improving ${weakest.skill} (score: ${weakest.score})`)
  }

  if (getOutputDaysThisWeek(sessions) < 3) {
    recommendations.push('Try to produce output at least 3 days this week')
  }

  if (mistakes.filter(m => !m.resolved).length > 0) {
    recommendations.push('Review your unresolved mistakes regularly')
  }

  if (topPatterns.length > 0) {
    recommendations.push(`Watch out for: ${topPatterns.map(p => p.pattern).join(', ')}`)
  }

  const weekStart = new Date()
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1) // Monday

  return {
    weekStart: weekStart.toISOString().slice(0, 10),
    outputDays: getOutputDaysThisWeek(sessions),
    speakingMinutes: getWeeklySpeakingMinutes(sessions),
    writingWords: getWeeklyWritingWords(sessions),
    weakSkills: weakSpots.map(w => w.skill),
    topPatterns,
    recommendations,
  }
}

/**
 * Format a weekly summary as a chalk-colored string for CLI display.
 */
export async function formatWeeklySummary(summary: WeeklyReviewSummary): Promise<string> {
  const chalk = (await import('chalk')).default

  const lines: string[] = []
  lines.push('')
  lines.push(chalk.bold('Weekly Review Summary'))
  lines.push('')
  lines.push(`  Output days: ${chalk.cyan(String(summary.outputDays))}`)
  lines.push(`  Speaking minutes: ${chalk.cyan(String(summary.speakingMinutes))}`)
  lines.push(`  Writing words: ${chalk.cyan(String(summary.writingWords))}`)

  if (summary.weakSkills.length > 0) {
    lines.push(`  Weak skills: ${chalk.yellow(summary.weakSkills.join(', '))}`)
  }

  if (summary.topPatterns.length > 0) {
    lines.push('')
    lines.push(chalk.bold('Top mistake patterns:'))
    for (const p of summary.topPatterns) {
      lines.push(`  ${chalk.red('-')} ${p.pattern} ${chalk.dim(`(${p.count}x)`)}`)
    }
  }

  if (summary.recommendations.length > 0) {
    lines.push('')
    lines.push(chalk.bold('Recommendations:'))
    for (const r of summary.recommendations) {
      lines.push(`  ${chalk.green('>')} ${r}`)
    }
  }

  return lines.join('\n')
}
