export function isTopicCompleted(topicId: string, completedTopics: string[]): boolean {
  return completedTopics.includes(topicId);
}

export function markTopicCompleted(topicId: string, completedTopics: string[]): string[] {
  if (completedTopics.includes(topicId)) {
    return [...completedTopics];
  }
  return [...completedTopics, topicId];
}

export function getInProgressTopics(completedTopics: string[], totalTopics: string[]): string[] {
  return totalTopics.filter((topicId) => !completedTopics.includes(topicId));
}

export function getCompletionStats(
  completedTopics: string[],
  totalTopics: string[],
): { completed: number; total: number; rate: number } {
  const completed = completedTopics.length;
  const total = totalTopics.length;
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100) / 100;
  return { completed, total, rate };
}
