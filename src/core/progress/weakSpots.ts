import type { SkillTrack } from '../schemas/common.js'

const SKILL_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

export function findWeakestSkill(
  skillScores: Record<SkillTrack, number>
): { skill: SkillTrack; score: number } {
  let weakest: SkillTrack = 'grammar'
  let minScore = skillScores['grammar']

  for (const skill of SKILL_ORDER) {
    if (skillScores[skill] < minScore) {
      minScore = skillScores[skill]
      weakest = skill
    }
  }

  return { skill: weakest, score: minScore }
}

export function findWeakSpots(
  skillScores: Record<SkillTrack, number>,
  threshold = 30
): Array<{ skill: SkillTrack; score: number }> {
  return SKILL_ORDER
    .filter((skill) => skillScores[skill] < threshold)
    .map((skill) => ({ skill, score: skillScores[skill] }))
    .sort((a, b) => {
      const scoreDiff = a.score - b.score
      if (scoreDiff !== 0) return scoreDiff
      return SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill)
    })
}