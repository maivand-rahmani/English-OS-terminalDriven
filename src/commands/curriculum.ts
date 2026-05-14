import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { defaultProgress } from '../core/storage/defaults.js'
import {
  initCurriculumBlueprint,
  getCurriculumBlueprint,
  hasCurriculumBlueprint,
} from '../core/content/curriculumBlueprint.js'
import { initRegistry } from '../core/content/registry.js'
import { initConceptRegistry } from '../core/content/conceptRegistry.js'
import { initCompetencyRegistry } from '../core/content/competencyRegistry.js'
import { LessonConceptIndexer } from '../core/content/conceptIndexer.js'
import { validateCurriculumAlignment } from '../core/content/curriculumValidator.js'
import { readJSON } from '../core/storage/jsonStore.js'
import { ProfileSchema } from '../core/schemas/profile.js'
import { ProgressSchema } from '../core/schemas/progress.js'
import type { CefrLevel } from '../core/schemas/common.js'

function getBlueprint() {
  if (hasCurriculumBlueprint()) return getCurriculumBlueprint()
  return initCurriculumBlueprint()
}

const VALID_LEVELS: CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2']

function renderRoad(road: any): void {
  console.log()
  console.log(chalk.bold(`${road.level} — ${road.label}`))
  console.log()
  console.log(`  ${road.description}`)
  console.log()
  console.log(`  ${chalk.bold('Estimated hours:')} ${road.estimatedHours}`)
  console.log(`  ${chalk.bold('Concepts:')} ${road.conceptOrdering.length}`)
  console.log()
  console.log(chalk.bold('  Skill domains:'))
  for (const domain of road.skillDomains) {
    console.log(`    ${chalk.cyan(domain.skill)}`)
    for (const comp of domain.competencies) {
      console.log(`      ${chalk.dim('•')} ${comp}`)
    }
  }
  console.log()
}

export function register(program: Command): void {
  const curriculumCmd = new Command('curriculum').description('Manage CEFR curriculum roadmap and validation')

  curriculumCmd
    .command('show')
    .description('Show CEFR roadmap for all levels or a specific level')
    .argument('[level]', 'CEFR level (A2/B1/B2/C1/C2)')
    .action((level?: string) => {
      try {
        const blueprint = getBlueprint()
        if (level) {
          const nl = level.toUpperCase() as CefrLevel
          if (!VALID_LEVELS.includes(nl)) {
            console.error(chalk.red(`Invalid level: "${level}". Valid levels: ${VALID_LEVELS.join(', ')}`))
            process.exit(1)
          }
          const roadmap = blueprint.getRoadmap(nl)
          if (!roadmap || (Array.isArray(roadmap) && roadmap.length === 0)) {
            console.error(chalk.red(`Level not found in blueprint: ${nl}`))
            process.exit(1)
          }
          for (const r of (Array.isArray(roadmap) ? roadmap : [roadmap])) renderRoad(r)
          process.exit(0)
        }
        for (const lvl of blueprint.getProgressionPath()) {
          const roadmap = blueprint.getRoadmap(lvl)
          if (!roadmap) continue
          for (const r of (Array.isArray(roadmap) ? roadmap : [roadmap])) renderRoad(r)
        }
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  curriculumCmd
    .command('boundaries')
    .description('Show level boundary information for all transitions')
    .action(() => {
      try {
        const blueprint = getBlueprint()
        const levels = blueprint.getProgressionPath()
        console.log()
        console.log(chalk.bold('Level Boundaries'))
        console.log()
        for (let i = 0; i < levels.length - 1; i++) {
          const fromLevel = levels[i]
          const toLevel = levels[i + 1]
          const boundaries = blueprint.getBoundaries(fromLevel)
          console.log(chalk.cyan(`${fromLevel} → ${toLevel}`))
          console.log()
          if (boundaries.length === 0) {
            console.log('  No boundaries defined for this transition.')
            console.log()
            continue
          }
          for (const boundary of boundaries) {
            console.log(`  ${chalk.bold(boundary.skill)}`)
            console.log(`    Distinguishing features:`)
            for (const f of boundary.distinguishingFeatures) {
              console.log(`      ${chalk.dim('•')} ${f}`)
            }
            console.log(`    New competencies:`)
            for (const comp of boundary.newCompetencies) {
              console.log(`      ${chalk.dim('•')} ${comp}`)
            }
            console.log()
          }
        }
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  curriculumCmd
    .command('transitions')
    .description('Show mastery thresholds needed to advance levels')
    .action(() => {
      try {
        const blueprint = getBlueprint()
        const levels = blueprint.getProgressionPath()
        console.log()
        console.log(chalk.bold('Level Transitions'))
        console.log()
        for (const fromLevel of levels) {
          const t = blueprint.getTransition(fromLevel)
          if (!t) continue
          console.log(chalk.cyan(`${t.fromLevel} → ${t.toLevel}`))
          console.log(`  Mastery threshold: ${Math.round(t.masteryThreshold * 100)}%`)
          console.log(`  Min practice hours: ${t.minimumPracticeHours}h`)
          console.log(`  Min days: ${t.minDays}  Recommended: ${t.recommendedDays} days`)
          console.log(`  Required concepts (${t.requiredConcepts.length}):`)
          for (const c of t.requiredConcepts) {
            console.log(`    ${chalk.dim('•')} ${chalk.cyan(c)}`)
          }
          console.log()
        }
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  curriculumCmd
    .command('progress')
    .description('Show progress toward next level')
    .action(async () => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        if (!existsSync(join(dataDir, 'profile.json'))) {
          console.log()
          console.log('No learner profile found. Start a session to begin tracking:')
          console.log(`  ${chalk.cyan('eng start')}`)
          console.log()
          process.exit(0)
        }
        const profile = await readJSON(join(dataDir, 'profile.json'), ProfileSchema, {
          id: '', displayName: 'Learner', nativeLanguage: 'ru' as const,
          targetLanguage: 'en' as const, currentLevel: 'A2' as CefrLevel,
          skillLevels: { grammar: 'A2', vocabulary: 'A2', listening: 'A2', speaking: 'A2', writing: 'A2' },
          skillScores: { grammar: 10, vocabulary: 10, listening: 5, speaking: 5, writing: 5 },
          dailyGoalMinutes: 120, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        })
        const progress = await readJSON(join(dataDir, 'progress.json'), ProgressSchema, {
          skillScores: { grammar: 10, vocabulary: 10, listening: 5, speaking: 5, writing: 5 },
          completedTopics: [], lessonChecklistState: {}, scoreEvents: [],
          adaptiveState: defaultProgress().adaptiveState,
        })
        const blueprint = getBlueprint()
        const currentLevel = profile.currentLevel
        const transition = blueprint.getTransition(currentLevel)

        console.log()
        console.log(chalk.bold(`Current level: ${currentLevel}`))
        if (!transition) {
          console.log()
          console.log(chalk.green('You are at the highest CEFR level (C2). No further transitions defined.'))
          console.log()
          process.exit(0)
        }
        const nextLevel = transition.toLevel
        const roadmap = blueprint.getRoadmap(currentLevel)
        const road = Array.isArray(roadmap) ? roadmap[0] : roadmap

        console.log(chalk.bold(`Next level: ${nextLevel}`))
        console.log()

        const skills = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const
        console.log(chalk.bold('Skill scores:'))
        for (const skill of skills) {
          const score = progress.skillScores[skill] ?? 0
          console.log(`  ${skill.padEnd(12)} ${String(score).padStart(3)}/100`)
        }
        console.log()

        console.log(chalk.bold('Transition requirements:'))
        console.log(`  Mastery threshold: ${Math.round(transition.masteryThreshold * 100)}%`)
        console.log(`  Min practice hours: ${transition.minimumPracticeHours}h`)
        console.log(`  Min days: ${transition.minDays}  Recommended: ${transition.recommendedDays} days`)
        console.log()

        if (road && road.conceptOrdering.length > 0) {
          console.log(chalk.bold('Required concepts to master:'))
          const completedSet = new Set(progress.completedTopics)
          const coreConcepts = road.conceptOrdering.filter((c: any) => c.requiredForLevelUp)
          if (coreConcepts.length === 0) {
            console.log('  No concepts marked as required for level progression.')
          } else {
            for (const entry of coreConcepts) {
              const done = completedSet.has(entry.conceptId)
              const icon = done ? chalk.green('✓') : chalk.yellow('○')
              console.log(`  ${icon} ${chalk.cyan(entry.conceptId)} [${entry.reviewPriority === 'core' ? chalk.bold('core') : chalk.dim(entry.reviewPriority)}]`)
            }
          }
        }
        console.log()

        const completedSet = new Set(progress.completedTopics)
        const remainingCore = road ? road.conceptOrdering.filter((c: any) => c.requiredForLevelUp && !completedSet.has(c.conceptId)) : []
        if (remainingCore.length === 0) {
          console.log(chalk.green('All required core concepts for this level are completed!'))
        } else {
          console.log(`${chalk.yellow(`${remainingCore.length} core concept(s)`)} remaining to reach mastery threshold.`)
        }
        const avgScore = skills.reduce((sum, s) => sum + (progress.skillScores[s] ?? 0), 0) / skills.length
        const thresholdPct = transition.masteryThreshold * 100
        if (avgScore >= thresholdPct) {
          console.log(chalk.green(`Average skill score (${Math.round(avgScore)}%) meets mastery threshold (${thresholdPct}%).`))
        } else {
          console.log(chalk.yellow(`Average skill score (${Math.round(avgScore)}%) below mastery threshold (${thresholdPct}%).`))
        }
        console.log()
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  curriculumCmd
    .command('validate')
    .description('Check blueprint alignment with installed concepts and lessons')
    .action(() => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)
        const registry = initRegistry(contentDir)
        const conceptReg = initConceptRegistry()
        const competencyReg = initCompetencyRegistry()
        const indexer = new LessonConceptIndexer()
        const allLessons = registry.getAllLessons()
        indexer.build(allLessons, conceptReg)
        const blueprint = hasCurriculumBlueprint() ? getCurriculumBlueprint() : initCurriculumBlueprint()
        const report = validateCurriculumAlignment(blueprint, conceptReg, indexer, competencyReg)

        console.log()
        console.log(chalk.bold('Curriculum Alignment Report'))
        console.log()

        if (report.gaps.length === 0) {
          console.log(chalk.green('No gaps found.'))
        } else {
          console.log(chalk.yellow(`Gaps (${report.gaps.length}):`))
          for (const gap of report.gaps) {
            const icon = gap.type === 'missing-concept' || gap.type === 'level-mismatch' ? chalk.red('✖') : chalk.yellow('!')
            const levelTag = gap.level ? chalk.dim(`[${gap.level}]`) : ''
            console.log(`  ${icon} ${levelTag} ${gap.message}`)
          }
        }
        console.log()

        console.log(chalk.bold('Coverage per level:'))
        const levelEntries = Object.entries(report.coverage.perLevel)
        if (levelEntries.length === 0) {
          console.log('  No levels defined in blueprint.')
        } else {
          for (const [level, snap] of levelEntries) {
            const pct = Math.round(snap.ratio * 100)
            const color = pct >= 80 ? chalk.green : pct >= 50 ? chalk.yellow : chalk.red
            console.log(`  ${chalk.cyan(level.padEnd(4))} ${color(`${pct}%`)}  (${snap.coveredConcepts}/${snap.totalConcepts} concepts)`)
          }
        }
        console.log()

        console.log(chalk.bold('Coverage per skill:'))
        for (const [skill, snap] of Object.entries(report.coverage.perSkill)) {
          const pct = Math.round(snap.ratio * 100)
          const color = pct >= 80 ? chalk.green : pct >= 50 ? chalk.yellow : chalk.red
          console.log(`  ${chalk.cyan(skill.padEnd(12))} ${color(`${pct}%`)}  (${snap.coveredConcepts}/${snap.totalConcepts} concepts)`)
        }
        console.log()

        if (report.coverage.perCompetency) {
          console.log(chalk.bold('Coverage per competency:'))
          for (const [competencyId, snap] of Object.entries(report.coverage.perCompetency)) {
            const pct = Math.round(snap.ratio * 100)
            const color = pct >= 80 ? chalk.green : pct >= 50 ? chalk.yellow : chalk.red
            console.log(`  ${chalk.cyan(competencyId.padEnd(36))} ${color(`${pct}%`)}  (${snap.coveredConcepts} lesson links)`)
          }
          console.log()
        }

        if (report.levelBoundaryIssues.length > 0) {
          console.log(chalk.yellow(`Boundary issues (${report.levelBoundaryIssues.length}):`))
          for (const issue of report.levelBoundaryIssues) {
            console.log(`  ${chalk.yellow('!')} ${issue}`)
          }
          console.log()
        }

        console.log(chalk.bold('Recommended actions:'))
        for (const action of report.recommendedActions) {
          console.log(`  ${chalk.dim('→')} ${action}`)
        }
        console.log()
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  curriculumCmd.addHelpText('after', `
Examples:
  ${chalk.green('eng curriculum show')}              Show all CEFR roadmap levels
  ${chalk.green('eng curriculum show B1')}           Show B1 roadmap details
  ${chalk.green('eng curriculum boundaries')}         Show level boundaries per skill
  ${chalk.green('eng curriculum transitions')}        Show mastery thresholds
  ${chalk.green('eng curriculum progress')}           Show progress toward next level
  ${chalk.green('eng curriculum validate')}           Check blueprint alignment
`)

  program.addCommand(curriculumCmd)
}
