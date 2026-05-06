import { describe, it, test, expect } from 'vitest';
import { scoreToCefr, overallLevel } from '../../src/core/progress/levels.js';

describe('scoreToCefr', () => {
  describe('boundary values', () => {
    test.each([
      [0, 'A2'],
      [20, 'A2'],
      [21, 'B1'],
      [40, 'B1'],
      [41, 'B2'],
      [60, 'B2'],
      [61, 'C1'],
      [80, 'C1'],
      [81, 'C2'],
      [100, 'C2'],
    ])('scoreToCefr(%i) = %s', (score, expected) => {
      expect(scoreToCefr(score)).toBe(expected);
    });
  });

  describe('midpoints', () => {
    test.each([
      [10, 'A2'],
      [30, 'B1'],
      [50, 'B2'],
      [70, 'C1'],
      [90, 'C2'],
    ])('scoreToCefr(%i) = %s', (score, expected) => {
      expect(scoreToCefr(score)).toBe(expected);
    });
  });

  describe('clamp', () => {
    it('clamps below 0 to A2', () => {
      expect(scoreToCefr(-50)).toBe('A2');
      expect(scoreToCefr(-1)).toBe('A2');
    });

    it('clamps above 100 to C2', () => {
      expect(scoreToCefr(150)).toBe('C2');
      expect(scoreToCefr(101)).toBe('C2');
    });
  });
});

describe('overallLevel', () => {
  it('uniform scores of 50 → B2', () => {
    const scores = { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 };
    expect(overallLevel(scores)).toBe('B2');
  });

  it('uniform scores of 90 → C2', () => {
    const scores = { grammar: 90, vocabulary: 90, listening: 90, speaking: 90, writing: 90 };
    expect(overallLevel(scores)).toBe('C2');
  });

  it('mixed scores with correct average', () => {
    const scores = { grammar: 60, vocabulary: 80, listening: 40, speaking: 20, writing: 100 };
    expect(overallLevel(scores)).toBe('B2');
  });

  it('default initial scores (10,10,5,5,5) → avg=7 → A2', () => {
    const scores = { grammar: 10, vocabulary: 10, listening: 5, speaking: 5, writing: 5 };
    expect(overallLevel(scores)).toBe('A2');
  });

  it('all 0 → A2', () => {
    const scores = { grammar: 0, vocabulary: 0, listening: 0, speaking: 0, writing: 0 };
    expect(overallLevel(scores)).toBe('A2');
  });

  it('all 100 → C2', () => {
    const scores = { grammar: 100, vocabulary: 100, listening: 100, speaking: 100, writing: 100 };
    expect(overallLevel(scores)).toBe('C2');
  });
});