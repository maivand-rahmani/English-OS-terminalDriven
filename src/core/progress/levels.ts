import type { CefrLevel, SkillTrack } from '../schemas/common.js';
import type { AdaptiveProgressState } from '../schemas/progress.js';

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

/**
 * Compute readiness for each track using score plus adaptive mastery signals.
 * This stays deterministic for now while exposing a more probabilistic-shaped API.
 */
export function computeTrackReadiness(
  skillScores: Record<SkillTrack, number>,
  adaptiveState?: AdaptiveProgressState,
): Record<SkillTrack, number> {
  const tracks: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'];
  const conceptMasteries = Object.values(adaptiveState?.conceptMastery ?? {});
  const competencyMasteries = Object.values(adaptiveState?.competencyMastery ?? {});

  const avgConceptMastery = conceptMasteries.length > 0
    ? conceptMasteries.reduce((sum, item) => sum + item.mastery, 0) / conceptMasteries.length
    : 0;
  const avgCompetencyMastery = competencyMasteries.length > 0
    ? competencyMasteries.reduce((sum, item) => sum + item.mastery, 0) / competencyMasteries.length
    : 0;

  return Object.fromEntries(
    tracks.map((track) => {
      const scoreComponent = (skillScores[track] ?? 0) / 100;
      const readiness = Math.min(
        1,
        scoreComponent * 0.7 + avgConceptMastery * 0.2 + avgCompetencyMastery * 0.1,
      );
      return [track, readiness];
    }),
  ) as Record<SkillTrack, number>;
}

export function synthesizedOverallLevel(
  skillScores: Record<SkillTrack, number>,
  adaptiveState?: AdaptiveProgressState,
): CefrLevel {
  const readiness = computeTrackReadiness(skillScores, adaptiveState);
  const averageReadiness = Object.values(readiness).reduce((sum, value) => sum + value, 0) / 5;
  return scoreToCefr(Math.round(averageReadiness * 100));
}
