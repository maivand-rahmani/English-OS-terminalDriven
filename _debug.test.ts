
import { describe, it, expect } from 'vitest'
import { TaxonomyRegistry } from './src/core/content/taxonomyRegistry'

describe('debug cycle', () => {
  it('detects cycles', () => {
    const reg = new TaxonomyRegistry()
    reg.add({ id: 'a', label: 'A', aliases: [], parentId: 'b' })
    reg.add({ id: 'b', label: 'B', aliases: [], parentId: 'a' })
    const issues = reg.validate()
    console.log('DEBUG issues count:', issues.length)
    issues.forEach(i => console.log('DEBUG issue:', i.type, i.message))
    expect(issues.length).toBeGreaterThanOrEqual(1)
  })
})
