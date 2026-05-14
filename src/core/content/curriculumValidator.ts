import type { CurriculumBlueprint } from './curriculumBlueprint.js'
import type { ConceptRegistry } from './conceptRegistry.js'
import type { CompetencyRegistry } from './competencyRegistry.js'
import type { LessonConceptIndexer } from './conceptIndexer.js'
import type { ExerciseTemplateRegistry } from './exerciseTemplates.js'
import type { IntegrityIssue } from './registry.js'
import type { CefrLevel, SkillTrack } from '../schemas/common.js'

// ── Types ──

export interface CurriculumGap {
  type:
    | 'missing-concept'
    | 'missing-lesson'
    | 'level-mismatch'
    | 'ordering-conflict'
    | 'uncovered-concept'
    | 'uncovered-skill'
    | 'missing-competency'
    | 'uncovered-competency'
    | 'competency-link'
    | 'spiral-gap'
    | 'missing-error-modeling'
  level?: CefrLevel
  skill?: SkillTrack
  conceptId?: string
  competencyId?: string
  message: string
}

export interface CoverageSnapshot {
  totalConcepts: number
  coveredConcepts: number
  ratio: number
}

export interface CurriculumAlignmentReport {
  gaps: CurriculumGap[]
  coverage: {
    perLevel: Record<string, CoverageSnapshot>
    perSkill: Record<string, CoverageSnapshot>
    perCompetency?: Record<string, CoverageSnapshot>
  }
  levelBoundaryIssues: string[]
  recommendedActions: string[]
}

// ── Main validation ──

export function validateCurriculumAlignment(
  blueprint: CurriculumBlueprint,
  conceptReg: ConceptRegistry,
  indexer?: LessonConceptIndexer,
  competencyReg?: CompetencyRegistry,
): CurriculumAlignmentReport {
  const gaps: CurriculumGap[] = []
  const levels = blueprint.getProgressionPath()
  const allSkills: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

  // Map concept IDs to skills via registry taxonomy
  const conceptToSkill = new Map<string, SkillTrack>()

  for (const level of levels) {
    const entries = blueprint.getConceptOrdering(level)

    // Check each concept entry
    for (const entry of entries) {
      const exists = conceptReg.has(entry.conceptId)

      if (!exists) {
        gaps.push({
          type: 'missing-concept',
          level,
          conceptId: entry.conceptId,
          message: `Concept "${entry.conceptId}" referenced in "${level}" roadmap not found in ConceptRegistry`,
        })
      } else {
        // Check level mismatch
        const concept = conceptReg.get(entry.conceptId)
        if (concept && concept.level !== level) {
          gaps.push({
            type: 'level-mismatch',
            level,
            conceptId: entry.conceptId,
            message: `Concept "${entry.conceptId}" is defined at level "${concept.level}" in registry but referenced in "${level}" roadmap`,
          })
        }

        // Build concept-to-skill mapping from registry taxonomy
        if (concept) {
          const skill = extractSkillFromTaxonomy(concept.taxonomy)
          if (skill) {
            conceptToSkill.set(entry.conceptId, skill)
          }
        }

        // Check coverage via indexer
        if (indexer) {
          const coverage = indexer.getConceptCoverage(entry.conceptId, conceptReg)
          if (coverage.lessonCount === 0) {
            gaps.push({
              type: 'uncovered-concept',
              level,
              conceptId: entry.conceptId,
              message: `Concept "${entry.conceptId}" in "${level}" roadmap has no lessons covering it`,
            })
          }
        }
      }
    }

    // Check ordering conflicts (duplicate order values)
    const seenOrders = new Map<number, string>()
    for (const entry of entries) {
      const existing = seenOrders.get(entry.order)
      if (existing !== undefined) {
        gaps.push({
          type: 'ordering-conflict',
          level,
          conceptId: `${existing}, ${entry.conceptId}`,
          message: `Concepts "${existing}" and "${entry.conceptId}" have the same order (${entry.order}) in "${level}" roadmap`,
        })
      }
      seenOrders.set(entry.order, entry.conceptId)
    }
  }

  // Build per-level coverage snapshots
  const perLevel: Record<string, CoverageSnapshot> = {}
  for (const level of levels) {
    const entries = blueprint.getConceptOrdering(level)
    const totalConcepts = entries.length
    let registryCount = 0
    let coveredCount = 0

    for (const entry of entries) {
      if (conceptReg.has(entry.conceptId)) {
        registryCount++
        if (indexer) {
          const coverage = indexer.getConceptCoverage(entry.conceptId, conceptReg)
          if (coverage.lessonCount > 0) {
            coveredCount++
          }
        }
      }
    }

    // Without indexer, concepts in registry are considered "covered"
    const effectiveCovered = indexer ? coveredCount : registryCount

    perLevel[level] = {
      totalConcepts,
      coveredConcepts: effectiveCovered,
      ratio: totalConcepts > 0 ? effectiveCovered / totalConcepts : 0,
    }
  }

  // Build per-skill coverage snapshots
  const perSkill: Record<string, CoverageSnapshot> = {}
  const perCompetency: Record<string, CoverageSnapshot> = {}
  const skillTotalMap = new Map<SkillTrack, number>()
  const skillCoveredMap = new Map<SkillTrack, number>()

  for (const skill of allSkills) {
    skillTotalMap.set(skill, 0)
    skillCoveredMap.set(skill, 0)
  }

  for (const [conceptId, skill] of conceptToSkill) {
    skillTotalMap.set(skill, (skillTotalMap.get(skill) ?? 0) + 1)

    if (indexer) {
      const coverage = indexer.getConceptCoverage(conceptId, conceptReg)
      if (coverage.lessonCount > 0) {
        skillCoveredMap.set(skill, (skillCoveredMap.get(skill) ?? 0) + 1)
      }
    } else {
      // Without indexer, all registry-mapped concepts are "covered"
      skillCoveredMap.set(skill, (skillCoveredMap.get(skill) ?? 0) + 1)
    }
  }

  for (const skill of allSkills) {
    const total = skillTotalMap.get(skill) ?? 0
    const covered = skillCoveredMap.get(skill) ?? 0
    perSkill[skill] = {
      totalConcepts: total,
      coveredConcepts: covered,
      ratio: total > 0 ? covered / total : 0,
    }
  }

  if (competencyReg) {
    for (const competency of competencyReg.getAll()) {
      const lessonIds = indexer?.getLessonsForCompetency(competency.id) ?? []
      perCompetency[competency.id] = {
        totalConcepts: competency.supportingConcepts.length,
        coveredConcepts: lessonIds.length,
        ratio: lessonIds.length > 0 ? 1 : 0,
      }

      if (lessonIds.length === 0) {
        gaps.push({
          type: 'uncovered-competency',
          level: competency.level,
          skill: competency.track,
          competencyId: competency.id,
          message: `Competency "${competency.id}" has no lessons explicitly linked via primaryCompetencyId`,
        })
      }
    }
  }

  for (const concept of conceptReg.getAll()) {
    const primaryCompetencies = concept.primaryCompetencies ?? []
    const commonErrors = concept.commonErrors ?? []
    const repairStrategies = concept.repairStrategies ?? []
    const fossilizationRisk = concept.fossilizationRisk ?? 'low'

    if (competencyReg && primaryCompetencies.length === 0) {
      gaps.push({
        type: 'competency-link',
        level: concept.level,
        conceptId: concept.id,
        message: `Concept "${concept.id}" is missing a primary competency link`,
      })
    }

    if (competencyReg) {
      for (const competencyId of primaryCompetencies) {
        if (!competencyReg.has(competencyId)) {
          gaps.push({
            type: 'missing-competency',
            level: concept.level,
            conceptId: concept.id,
            competencyId,
            message: `Concept "${concept.id}" references missing competency "${competencyId}"`,
          })
        }
      }
    }

    if (fossilizationRisk === 'high' && (commonErrors.length === 0 || repairStrategies.length === 0)) {
      gaps.push({
        type: 'missing-error-modeling',
        level: concept.level,
        conceptId: concept.id,
        message: `High-risk concept "${concept.id}" must define commonErrors and repairStrategies`,
      })
    }
  }

  if (indexer) {
    const progression = blueprint.getProgressionPath()
    for (let i = 1; i < progression.length; i++) {
      const currentLevel = progression[i]
      const priorLevels = new Set(progression.slice(0, i))

      const currentLevelLessons = conceptReg.getAll()
        .filter(concept => concept.level === currentLevel)
        .flatMap(concept => indexer.getLessonsForConcept(concept.id))

      const hasSpiralReuse = currentLevelLessons.some((lessonId) => {
        const concepts = indexer.getConceptsForLesson(lessonId)
        return concepts.some((conceptId) => {
          const concept = conceptReg.get(conceptId)
          return concept ? priorLevels.has(concept.level) : false
        })
      })

      if (currentLevelLessons.length > 0 && !hasSpiralReuse) {
        gaps.push({
          type: 'spiral-gap',
          level: currentLevel,
          message: `Level "${currentLevel}" has no lessons revisiting concepts from earlier levels`,
        })
      }
    }
  }

  // Level boundary issues
  const levelBoundaryIssues = checkLevelBoundaries(blueprint, conceptReg)

  // Recommended actions
  const partialReport: CurriculumAlignmentReport = {
    gaps,
    coverage: { perLevel, perSkill, perCompetency: Object.keys(perCompetency).length > 0 ? perCompetency : undefined },
    levelBoundaryIssues,
    recommendedActions: [],
  }
  const recommendedActions = getRecommendedActions(partialReport)

  return {
    gaps,
    coverage: { perLevel, perSkill, perCompetency: Object.keys(perCompetency).length > 0 ? perCompetency : undefined },
    levelBoundaryIssues,
    recommendedActions,
  }
}

// ── Concept coverage (without registry — pure indexer based) ──

export function checkConceptCoverage(
  blueprint: CurriculumBlueprint,
  indexer: LessonConceptIndexer,
): { perLevel: Record<string, CoverageSnapshot>; perSkill: Record<string, CoverageSnapshot> } {
  const perLevel: Record<string, CoverageSnapshot> = {}
  const perSkill: Record<string, CoverageSnapshot> = {}
  const levels = blueprint.getProgressionPath()
  const allSkills: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

  for (const level of levels) {
    const entries = blueprint.getConceptOrdering(level)
    let coveredCount = 0

    for (const entry of entries) {
      const coverage = indexer.getConceptCoverage(entry.conceptId)
      if (coverage.lessonCount > 0) {
        coveredCount++
      }
    }

    perLevel[level] = {
      totalConcepts: entries.length,
      coveredConcepts: coveredCount,
      ratio: entries.length > 0 ? coveredCount / entries.length : 0,
    }
  }

  // Per-skill: aggregate all levels (no concept-to-skill mapping available without conceptReg)
  const allEntries = levels.flatMap(l => blueprint.getConceptOrdering(l))
  let totalCovered = 0
  for (const entry of allEntries) {
    const coverage = indexer.getConceptCoverage(entry.conceptId)
    if (coverage.lessonCount > 0) {
      totalCovered++
    }
  }

  for (const skill of allSkills) {
    perSkill[skill] = {
      totalConcepts: allEntries.length,
      coveredConcepts: totalCovered,
      ratio: allEntries.length > 0 ? totalCovered / allEntries.length : 0,
    }
  }

  return { perLevel, perSkill }
}

// ── Level boundaries ──

export function checkLevelBoundaries(
  blueprint: CurriculumBlueprint,
  conceptReg: ConceptRegistry,
): string[] {
  const issues: string[] = []
  const levels = blueprint.getProgressionPath()

  for (let i = 0; i < levels.length - 1; i++) {
    const fromLevel = levels[i]
    const toLevel = levels[i + 1]

    for (const boundary of blueprint.getBoundaries(fromLevel)) {
      // Check newCompetencies for concept ID references
      for (const competency of boundary.newCompetencies) {
        if (!conceptReg.has(competency)) continue

        const concept = conceptReg.get(competency)
        if (concept && !isLevelInRange(concept.level, fromLevel, toLevel)) {
          issues.push(
            `Concept "${competency}" is at level "${concept.level}" but referenced in boundary from "${fromLevel}" to "${toLevel}" (skill: ${boundary.skill})`,
          )
        }
      }

      // Check distinguishingFeatures for concept ID references
      for (const feature of boundary.distinguishingFeatures) {
        if (!conceptReg.has(feature)) continue

        const concept = conceptReg.get(feature)
        if (concept && !isLevelInRange(concept.level, fromLevel, toLevel)) {
          issues.push(
            `Concept "${feature}" in distinguishing features is at level "${concept.level}" but boundary is from "${fromLevel}" to "${toLevel}"`,
          )
        }
      }
    }
  }

  return issues
}

// ── Recommended actions ──

export function getRecommendedActions(report: CurriculumAlignmentReport): string[] {
  const actions: string[] = []

  const missingConcepts = report.gaps.filter(g => g.type === 'missing-concept')
  if (missingConcepts.length > 0) {
    const ids = [...new Set(missingConcepts.map(g => g.conceptId!).filter(Boolean))]
    actions.push(
      `Add ${ids.length} missing concept(s) to ConceptRegistry: ${ids.join(', ')}`,
    )
  }

  const levelMismatches = report.gaps.filter(g => g.type === 'level-mismatch')
  if (levelMismatches.length > 0) {
    actions.push(
      `Fix ${levelMismatches.length} level mismatch(es): concept levels in registry differ from blueprint assignments`,
    )
  }

  const uncoveredConcepts = report.gaps.filter(g => g.type === 'uncovered-concept')
  if (uncoveredConcepts.length > 0) {
    const ids = [...new Set(uncoveredConcepts.map(g => g.conceptId!).filter(Boolean))]
    actions.push(
      `Create lessons for ${ids.length} uncovered concept(s) to improve coverage: ${ids.join(', ')}`,
    )
  }

  const orderingConflicts = report.gaps.filter(g => g.type === 'ordering-conflict')
  if (orderingConflicts.length > 0) {
    actions.push(
      `Resolve ${orderingConflicts.length} ordering conflict(s): duplicate order values in concept ordering`,
    )
  }

  if (report.levelBoundaryIssues.length > 0) {
    actions.push(
      `Review ${report.levelBoundaryIssues.length} level boundary issue(s) affecting skill progression`,
    )
  }

  const missingCompetencies = report.gaps.filter(g => g.type === 'missing-competency')
  if (missingCompetencies.length > 0) {
    const ids = [...new Set(missingCompetencies.map(g => g.competencyId!).filter(Boolean))]
    actions.push(
      `Define ${ids.length} missing competency link target(s): ${ids.join(', ')}`,
    )
  }

  const uncoveredCompetencies = report.gaps.filter(g => g.type === 'uncovered-competency')
  if (uncoveredCompetencies.length > 0) {
    const ids = [...new Set(uncoveredCompetencies.map(g => g.competencyId!).filter(Boolean))]
    actions.push(
      `Author lesson coverage for ${ids.length} uncovered competence(s): ${ids.join(', ')}`,
    )
  }

  const missingErrorModeling = report.gaps.filter(g => g.type === 'missing-error-modeling')
  if (missingErrorModeling.length > 0) {
    actions.push(
      `Add learner error modeling metadata for ${missingErrorModeling.length} high-risk concept(s)`,
    )
  }

  const spiralGaps = report.gaps.filter(g => g.type === 'spiral-gap')
  if (spiralGaps.length > 0) {
    actions.push(
      `Add spiral reinforcement lessons for ${spiralGaps.length} level(s) with no cross-level revisitation`,
    )
  }

  const belowThreshold = Object.entries(report.coverage.perLevel).filter(
    ([, snap]) => snap.ratio < 0.8 && snap.totalConcepts > 0,
  )
  for (const [level, snap] of belowThreshold) {
    actions.push(
      `Increase lesson coverage for ${level}: currently ${Math.round(snap.ratio * 100)}% (${snap.coveredConcepts}/${snap.totalConcepts} concepts)`,
    )
  }

  if (actions.length === 0) {
    actions.push('All curriculum alignments are valid — no action required')
  }

  return actions
}

// ── Exercise template alignment ──

export function validateExerciseTemplateAlignment(
  templateReg: ExerciseTemplateRegistry,
  conceptReg: ConceptRegistry,
): IntegrityIssue[] {
  const issues: IntegrityIssue[] = []
  const templates = templateReg.listTemplates()

  for (const template of templates) {
    for (const tag of template.tags) {
      if (!conceptReg.has(tag)) {
        issues.push({
          type: 'warning',
          message: `Template "${template.id}" has tag "${tag}" not found in ConceptRegistry`,
        })
      }
    }
  }

  return issues
}

// ── Internal helpers ──

function extractSkillFromTaxonomy(taxonomy: string): SkillTrack | undefined {
  const validSkills: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
  const firstSegment = taxonomy.split('/')[0]
  if (validSkills.includes(firstSegment as SkillTrack)) {
    return firstSegment as SkillTrack
  }
  return undefined
}

function isLevelInRange(level: CefrLevel, fromLevel: CefrLevel, toLevel: CefrLevel): boolean {
  const order: CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2']
  const levelIdx = order.indexOf(level)
  const fromIdx = order.indexOf(fromLevel)
  const toIdx = order.indexOf(toLevel)

  if (levelIdx === -1 || fromIdx === -1 || toIdx === -1) return false
  return levelIdx >= fromIdx && levelIdx <= toIdx
}
