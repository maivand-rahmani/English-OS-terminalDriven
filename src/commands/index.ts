import { Command } from 'commander'
import { register as registerStart } from './start.js'
import { register as registerLesson } from './lesson.js'
import { register as registerPractice } from './practice.js'
import { register as registerSpeak } from './speak.js'
import { register as registerWrite } from './write.js'
import { register as registerLog } from './log.js'
import { register as registerStats } from './stats.js'
import { register as registerReview } from './review.js'
import { register as registerConfig } from './config.js'
import { register as registerContent } from './content.js'
import { register as registerCurriculum } from './curriculum.js'
import { register as registerStandards } from './standards.js'
import { register as registerTemplates } from './templates.js'
import { register as registerAuthor } from './author.js'

export function registerCommands(program: Command): void {
  registerStart(program)
  registerLesson(program)
  registerPractice(program)
  registerSpeak(program)
  registerWrite(program)
  registerLog(program)
  registerStats(program)
  registerReview(program)
  registerConfig(program)
  registerContent(program)
  registerCurriculum(program)
  registerStandards(program)
  registerTemplates(program)
  registerAuthor(program)
}
