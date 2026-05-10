/**
 * Compute the Damerau-Levenshtein distance between two strings.
 * Counts insertions, deletions, substitutions, and transpositions of
 * adjacent characters as single edits.
 */
export function damerauLevenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase().trim()
  const t = b.toLowerCase().trim()

  const n = s.length
  const m = t.length

  if (n === 0) return m
  if (m === 0) return n

  // Use a matrix sized (n+1) x (m+1)
  const d: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))

  for (let i = 0; i <= n; i++) d[i][0] = i
  for (let j = 0; j <= m; j++) d[0][j] = j

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1

      d[i][j] = Math.min(
        d[i - 1][j] + 1,       // deletion
        d[i][j - 1] + 1,       // insertion
        d[i - 1][j - 1] + cost, // substitution
      )

      // Transposition check
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + cost)
      }
    }
  }

  return d[n][m]
}

/**
 * Check if two strings are fuzzy-equal within a given threshold.
 * Normalized distance = distance / max(length of target, 1).
 * Returns true if normalized distance <= threshold.
 * Default threshold is 0.25 (25% of target length).
 */
export function fuzzyMatch(
  input: string,
  target: string,
  threshold: number = 0.25,
): boolean {
  const normInput = input.toLowerCase().trim()
  const normTarget = target.toLowerCase().trim()

  const maxLen = Math.max(normTarget.length, 1)
  const distance = damerauLevenshteinDistance(normInput, normTarget)

  return distance / maxLen <= threshold
}

/**
 * Find the best matching candidate from a list.
 * Returns the candidate with the highest normalized similarity score
 * (1 - distance / maxLen), or null if candidates is empty.
 */
export function findBestMatch(
  input: string,
  candidates: string[],
): { best: string; score: number } | null {
  if (candidates.length === 0) return null

  let bestScore = -1
  let best = ''

  const normInput = input.toLowerCase().trim()

  for (const candidate of candidates) {
    const normCandidate = candidate.toLowerCase().trim()
    const maxLen = Math.max(normInput.length, normCandidate.length, 1)
    const distance = damerauLevenshteinDistance(normInput, normCandidate)
    const score = 1 - distance / maxLen

    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  }

  return { best, score: bestScore }
}

/**
 * Check if input is a minor typo of target.
 * Returns true when the strings are different (string inequality)
 * but fuzzyMatch considers them close enough.
 */
export function isTypo(input: string, target: string): boolean {
  if (input.toLowerCase().trim() === target.toLowerCase().trim()) return false
  return fuzzyMatch(input, target)
}
