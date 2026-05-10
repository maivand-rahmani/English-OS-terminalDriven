import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import { createBuiltinTemplates } from '../core/content/exerciseTemplates.js'

export function register(program: Command): void {
  const templatesCmd = new Command('templates').description('Manage exercise templates')

  templatesCmd
    .command('list')
    .description('List all exercise templates')
    .action(() => {
      try {
        const registry = createBuiltinTemplates()
        const templates = registry.listTemplates()

        console.log()
        console.log(chalk.bold('Exercise Templates'))
        console.log()

        if (templates.length === 0) {
          console.log('No exercise templates available.')
          process.exit(0)
        }

        for (const t of templates) {
          const skillStr = Object.entries(t.skillAffinity)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ')

          console.log(`  ${chalk.cyan(t.id)}`)
          console.log(`    Type:       ${t.exerciseType}`)
          console.log(`    Difficulty: ${t.difficultyBase}/10`)
          console.log(`    Skills:     ${skillStr}`)
          console.log()
        }

        console.log(`Total: ${templates.length} templates`)
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  templatesCmd
    .command('show')
    .description('Show full template definition and parameters')
    .argument('<id>', 'Template ID')
    .action((id: string) => {
      try {
        const registry = createBuiltinTemplates()
        const template = registry.getTemplate(id)

        if (!template) {
          console.error(chalk.red(`Template not found: ${id}`))
          process.exit(1)
        }

        const skillStr = Object.entries(template.skillAffinity)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')

        console.log()
        console.log(chalk.bold(`Template: ${chalk.cyan(template.id)}`))
        console.log()
        console.log(`  Name:        ${template.name}`)
        console.log(`  Type:        ${template.exerciseType}`)
        console.log(`  Description: ${template.description}`)
        console.log(`  Difficulty:  ${template.difficultyBase}/10`)
        console.log(`  Skill affinities: ${skillStr}`)
        console.log(`  Tags:        ${template.tags.join(', ')}`)
        console.log()

        if (template.parameters.length > 0) {
          console.log(chalk.bold('  Parameters:'))
          for (const param of template.parameters) {
            const required = param.required ? chalk.red('*required') : chalk.dim('optional')
            const defaultStr = param.defaultValue !== undefined ? `  default: ${param.defaultValue}` : ''
            console.log(`    ${chalk.cyan(param.name)} (${param.type}) ${required}${defaultStr}`)
            console.log(`      ${param.description}`)
          }
          console.log()
        }

        if (template.instructions.length > 0) {
          console.log(chalk.bold('  Instructions:'))
          for (const inst of template.instructions) {
            console.log(`    [${inst.language}] ${inst.text}`)
          }
          console.log()
        }

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  templatesCmd
    .command('by-type')
    .description('List templates filtered by exercise type')
    .argument('<type>', 'Exercise type (multiple-choice, fill-blank, rewrite, translate, free-answer, shadowing, monologue, writing)')
    .action((type: string) => {
      try {
        const registry = createBuiltinTemplates()
        const exerciseTypes = ['multiple-choice', 'fill-blank', 'rewrite', 'translate', 'free-answer', 'shadowing', 'monologue', 'writing']

        if (!exerciseTypes.includes(type)) {
          console.error(chalk.red(`Invalid type: "${type}". Valid types: ${exerciseTypes.join(', ')}`))
          process.exit(1)
        }

        const filtered = registry.getByType(type)

        console.log()
        console.log(chalk.bold(`Exercise Templates: ${chalk.cyan(type)}`))
        console.log()

        if (filtered.length === 0) {
          console.log(`No templates found for type "${type}".`)
          process.exit(0)
        }

        for (const t of filtered) {
          const skillStr = Object.entries(t.skillAffinity)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ')

          console.log(`  ${chalk.cyan(t.id)}`)
          console.log(`    Difficulty: ${t.difficultyBase}/10`)
          console.log(`    Skills:     ${skillStr}`)
          console.log()
        }

        console.log(`Total: ${filtered.length} templates of type "${type}"`)
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  templatesCmd.addHelpText('after', `
Examples:
  ${chalk.green('eng templates list')}                        List all templates
  ${chalk.green('eng templates show mcq-standard')}            Show template details
  ${chalk.green('eng templates by-type fill-blank')}           List fill-blank templates
`)

  program.addCommand(templatesCmd)
}
