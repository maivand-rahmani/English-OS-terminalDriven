import { describe, it, expect } from 'vitest';
import {
  isTopicCompleted,
  markTopicCompleted,
  getInProgressTopics,
  getCompletionStats,
} from '../../src/core/progress/completion.js';

describe('isTopicCompleted', () => {
  it('returns true for completed topic', () => {
    const completed = ['a1-hello', 'a2-introduce-yourself'];
    expect(isTopicCompleted('a1-hello', completed)).toBe(true);
  });

  it('returns false for not completed topic', () => {
    const completed = ['a1-hello'];
    expect(isTopicCompleted('a2-introduce-yourself', completed)).toBe(false);
  });

  it('returns false for empty array', () => {
    expect(isTopicCompleted('any-topic', [])).toBe(false);
  });
});

describe('markTopicCompleted', () => {
  it('adds new topic to empty array', () => {
    const result = markTopicCompleted('b1-present-perfect', []);
    expect(result).toEqual(['b1-present-perfect']);
  });

  it('adds new topic while keeping existing topics', () => {
    const completed = ['a1-hello'];
    const result = markTopicCompleted('a2-introduce-yourself', completed);
    expect(result).toEqual(['a1-hello', 'a2-introduce-yourself']);
  });

  it('is idempotent — marking same topic twice does not duplicate', () => {
    const completed = ['b1-present-perfect'];
    const result = markTopicCompleted('b1-present-perfect', completed);
    expect(result).toEqual(['b1-present-perfect']);
  });

  it('returns a copy when topic already exists (idempotent)', () => {
    const original = ['a1-hello'];
    const result = markTopicCompleted('a1-hello', original);
    expect(result).not.toBe(original);
    expect(result).toEqual(original);
  });

  it('immutability — original array unchanged', () => {
    const original: string[] = [];
    markTopicCompleted('a1-hello', original);
    expect(original).toEqual([]);
  });

  it('immutability with existing topics', () => {
    const original = ['a1-hello', 'a2-introduce-yourself'];
    markTopicCompleted('b1-present-perfect', original);
    expect(original).toEqual(['a1-hello', 'a2-introduce-yourself']);
  });
});

describe('getInProgressTopics', () => {
  it('returns uncompleted topics', () => {
    const completed = ['a1-hello'];
    const total = ['a1-hello', 'a2-introduce-yourself', 'b1-present-perfect'];
    expect(getInProgressTopics(completed, total)).toEqual([
      'a2-introduce-yourself',
      'b1-present-perfect',
    ]);
  });

  it('returns empty array when all topics completed', () => {
    const completed = ['a1-hello', 'a2-introduce-yourself'];
    const total = ['a1-hello', 'a2-introduce-yourself'];
    expect(getInProgressTopics(completed, total)).toEqual([]);
  });

  it('returns all topics when none completed', () => {
    const completed: string[] = [];
    const total = ['a1-hello', 'a2-introduce-yourself'];
    expect(getInProgressTopics(completed, total)).toEqual(['a1-hello', 'a2-introduce-yourself']);
  });
});

describe('getCompletionStats', () => {
  it('3/10 = 0.3 rate', () => {
    const completed = ['a1-hello', 'a2-introduce-yourself', 'b1-present-perfect'];
    const total = [
      'a1-hello',
      'a2-introduce-yourself',
      'b1-present-perfect',
      'b1-past-simple',
      'b1-future-will',
      'b2-perfect-continuous',
      'b2-reported-speech',
      'c1-modal-perfect',
      'c1-subjunctive',
      'c2-advanced-idioms',
    ];
    const result = getCompletionStats(completed, total);
    expect(result).toEqual({ completed: 3, total: 10, rate: 0.3 });
  });

  it('0 total returns 0 rate', () => {
    const result = getCompletionStats([], []);
    expect(result).toEqual({ completed: 0, total: 0, rate: 0 });
  });

  it('all completed = 1.0 rate', () => {
    const completed = ['a1-hello', 'a2-introduce-yourself'];
    const total = ['a1-hello', 'a2-introduce-yourself'];
    const result = getCompletionStats(completed, total);
    expect(result).toEqual({ completed: 2, total: 2, rate: 1 });
  });
});
