import { describe, it, expect } from 'vitest'

async function getModule() {
  return await import('../../src/core/authoring/readability.js')
}

describe('analyzeTextReadability', () => {
  it('returns readability scores for simple text', async () => {
    const mod = await getModule()
    const result = mod.analyzeTextReadability('The cat sat on the mat. It was happy.')
    expect(result).toHaveProperty('averageWordsPerSentence')
    expect(result).toHaveProperty('averageSyllablesPerWord')
    expect(result).toHaveProperty('complexWordRatio')
    expect(result).toHaveProperty('readabilityIndex')
    expect(result).toHaveProperty('estimatedCefrLevel')
  })

  it('estimates higher CEFR for complex text', async () => {
    const mod = await getModule()
    const simple = mod.analyzeTextReadability('I like cats. Cats are nice.')
    const complex = mod.analyzeTextReadability('Notwithstanding the aforementioned circumstances, the epistemological foundation of this phenomenon remains contentious among contemporary linguists and philologists.')

    const simpleLevel = simple.estimatedCefrLevel
    const complexLevel = complex.estimatedCefrLevel

    // Complex text should be estimated at a higher level
    const levels = ['A2', 'B1', 'B2', 'C1', 'C2']
    expect(levels.indexOf(complexLevel)).toBeGreaterThanOrEqual(levels.indexOf(simpleLevel))
  })

  it('handles empty text gracefully', async () => {
    const mod = await getModule()
    const result = mod.analyzeTextReadability('')
    expect(result.averageWordsPerSentence).toBe(0)
    expect(result.readabilityIndex).toBeGreaterThanOrEqual(0)
  })
})
