import { isSameWeek } from 'date-fns';
import type { StudySession, Mistake } from '../schemas/progress.js';
import type { SkillTrack } from '../schemas/common.js';
import { getMistakePatterns } from '../progress/mistakes.js';

export function computeStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0;

  const dateSet = new Set<string>();
  for (const session of sessions) {
    dateSet.add(new Date(session.date).toISOString().slice(0, 10));
  }

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  if (!dateSet.has(todayStr)) return 0;

  let streak = 0;
  const current = new Date(today);

  while (true) {
    const dateStr = current.toISOString().slice(0, 10);
    if (dateSet.has(dateStr)) {
      streak++;
      current.setDate(current.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

export function getThisWeekSessions(sessions: StudySession[]): StudySession[] {
  const today = new Date();
  return sessions.filter((session) =>
    isSameWeek(new Date(session.date), today, { weekStartsOn: 1 }),
  );
}

export function getWeeklyMinutes(sessions: StudySession[]): number {
  return getThisWeekSessions(sessions).reduce(
    (sum, s) => sum + s.durationMinutes,
    0,
  );
}

export function getOutputDaysThisWeek(sessions: StudySession[]): number {
  const days = new Set<string>();
  for (const session of getThisWeekSessions(sessions)) {
    if (session.outputDone) {
      days.add(new Date(session.date).toISOString().slice(0, 10));
    }
  }
  return days.size;
}

export function getWeeklySpeakingMinutes(sessions: StudySession[]): number {
  return getThisWeekSessions(sessions).reduce(
    (sum, s) => sum + s.speakingMinutes,
    0,
  );
}

export function getWeeklyWritingWords(sessions: StudySession[]): number {
  return getThisWeekSessions(sessions).reduce(
    (sum, s) => sum + s.writingWords,
    0,
  );
}

export function getInProgressTopics(
  sessions: StudySession[],
  completedTopics: string[],
): string[] {
  const allLessonIds = new Set<string>();
  for (const session of sessions) {
    for (const lessonId of session.lessonIds) {
      allLessonIds.add(lessonId);
    }
  }

  const completedSet = new Set(completedTopics);
  const inProgress = Array.from(allLessonIds).filter(
    (id) => !completedSet.has(id),
  );
  return inProgress.sort();
}

export function getTopWeakTopics(
  mistakes: Mistake[],
  topN?: number,
): Array<{ pattern: string; count: number }> {
  if (mistakes.length === 0) return [];

  const n = topN ?? 3;
  const patterns = getMistakePatterns(mistakes);
  return patterns.slice(0, n).map(({ pattern, count }) => ({ pattern, count }));
}

function capitalize(word: string): string {
  if (word.length === 0) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function getRecommendedAction(params: {
  weakestSkill: SkillTrack;
  skillScore: number;
  dueMistakesCount: number;
  outputDoneToday: boolean;
  inProgressTopics: string[];
}): { action: string; suggestion: string } {
  const {
    weakestSkill,
    skillScore,
    dueMistakesCount,
    outputDoneToday,
    inProgressTopics,
  } = params;

  if (dueMistakesCount > 0) {
    return {
      action: 'review',
      suggestion: "Review mistakes before starting new lessons. Run 'eng review'.",
    };
  }

  if (!outputDoneToday) {
    return {
      action: 'output',
      suggestion: "Produce output today. Run 'eng speak' or 'eng write'.",
    };
  }

  if (skillScore < 30) {
    return {
      action: 'practice',
      suggestion: `Practice ${capitalize(weakestSkill)} to improve your scores. Run 'eng practice ${weakestSkill}'.`,
    };
  }

  if (inProgressTopics.length > 0) {
    return {
      action: 'study',
      suggestion: `Continue with your in-progress topics. Run 'eng lesson ${inProgressTopics[0]}'.`,
    };
  }

  return {
    action: 'study',
    suggestion: "Study a new lesson to continue progressing. Run 'eng content list' to see available lessons.",
  };
}
