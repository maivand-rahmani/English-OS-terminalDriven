import { Text } from 'ink'
import { theme } from '../theme.js'

interface SkillBarProps {
  name: string
  level: string
  score: number
  barWidth?: number
}

function barColor(score: number): string {
  if (score >= 60) return theme.success
  if (score >= 30) return theme.warning
  return theme.error
}

export function SkillBar({ name, level, score, barWidth = 20 }: SkillBarProps) {
  const filled = Math.round((score / 100) * barWidth)
  const empty = barWidth - filled
  const color = barColor(score)
  const bar = '\u2588'.repeat(Math.max(0, filled)) + '\u2591'.repeat(Math.max(0, empty))

  return (
    <Text>
      <Text>{name.padEnd(11)}</Text>
      <Text>{level.padEnd(4)}</Text>
      <Text>{String(score).padStart(3)} </Text>
      <Text color={color}>{bar}</Text>
    </Text>
  )
}
