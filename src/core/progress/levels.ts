import type { CefrLevel, SkillTrack } from '../schemas/common.js';

/**
 * Maps a score (0-100) to a CEFR level.
 * Scores below 0 are clamped to 0, scores above 100 are clamped to 100.
 */
export function scoreToCefr(score: number): CefrLevel {
  const clamped = Math.max(0, Math.min(100, score));

  if (clamped <= 20) return 'A2';
  if (clamped <= 40) return 'B1';
  if (clamped <= 60) return 'B2';
  if (clamped <= 80) return 'C1';
  return 'C2';
}

/**
 * Computes the average of all 5 skill scores and maps to a CEFR level.
 */
export function overallLevel(skillScores: Record<SkillTrack, number>): CefrLevel {
  const tracks: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'];
  const sum = tracks.reduce((acc, track) => acc + skillScores[track], 0);
  const average = sum / 5;
  return scoreToCefr(average);
}