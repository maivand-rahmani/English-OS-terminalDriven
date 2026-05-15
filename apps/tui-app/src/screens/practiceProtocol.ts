import type { PracticeEvaluationMode, PracticeMode } from '../types.js'

const PROTOCOL_PREFIX = '@@ENG:PRACTICE:'

export interface SessionHeader {
  track: string
  mode: PracticeMode
  count: number
}

export type InputMode = 'text' | 'multiple-choice' | 'self-check'

export interface ExerciseBlock {
  number: number
  total: number
  type: string
  lessonId: string
  lessonTitle: string
  prompt: string
  options: string[]
  inputMode: InputMode
  evaluationMode: PracticeEvaluationMode
  practiceMode: PracticeMode
  expectedAnswers?: string[]
  sampleAnswer?: string
  selfCheckPrompt?: string
}

export interface ResultBlock {
  correct: boolean
  evaluationMode: PracticeEvaluationMode
  expected?: string
  sampleAnswer?: string
  explanation?: string
  delta?: number
}

export interface SummaryBlock {
  correct: number
  total: number
  percent: number
  timeMinutes: number
  timeSeconds: number
  mistakes?: number
  score?: number
  track?: string
  mode?: PracticeMode
}

export type ProtocolEvent =
  | { type: 'HEADER'; payload: SessionHeader }
  | { type: 'EXERCISE'; payload: ExerciseBlock }
  | { type: 'RESULT'; payload: ResultBlock }
  | { type: 'SUMMARY'; payload: SummaryBlock }

function parseEventLine(line: string): ProtocolEvent | null {
  if (!line.startsWith(PROTOCOL_PREFIX)) {
    return null
  }

  const rest = line.slice(PROTOCOL_PREFIX.length)
  const firstSpace = rest.indexOf(' ')
  if (firstSpace === -1) {
    return null
  }

  const type = rest.slice(0, firstSpace)
  const rawPayload = rest.slice(firstSpace + 1).trim()
  if (!rawPayload) {
    return null
  }

  try {
    const payload = JSON.parse(rawPayload) as Record<string, unknown>
    switch (type) {
      case 'HEADER':
        return { type, payload: payload as unknown as SessionHeader }
      case 'EXERCISE':
        return { type, payload: payload as unknown as ExerciseBlock }
      case 'RESULT':
        return { type, payload: payload as unknown as ResultBlock }
      case 'SUMMARY':
        return { type, payload: payload as unknown as SummaryBlock }
      default:
        return null
    }
  } catch {
    return null
  }
}

export function consumeProtocolBuffer(buffer: string): {
  events: ProtocolEvent[]
  rest: string
} {
  const lines = buffer.split('\n')
  const rest = buffer.endsWith('\n') ? '' : (lines.pop() ?? '')
  const events: ProtocolEvent[] = []

  for (const line of lines) {
    const event = parseEventLine(line.trim())
    if (event) {
      events.push(event)
    }
  }

  return { events, rest }
}

export function parseSessionHeader(text: string): SessionHeader | null {
  return parseEventLine(text)?.type === 'HEADER'
    ? (parseEventLine(text) as Extract<ProtocolEvent, { type: 'HEADER' }>).payload
    : null
}

export function parseExerciseBlock(text: string): ExerciseBlock | null {
  return parseEventLine(text)?.type === 'EXERCISE'
    ? (parseEventLine(text) as Extract<ProtocolEvent, { type: 'EXERCISE' }>).payload
    : null
}

export function parseResultBlock(text: string): ResultBlock | null {
  return parseEventLine(text)?.type === 'RESULT'
    ? (parseEventLine(text) as Extract<ProtocolEvent, { type: 'RESULT' }>).payload
    : null
}

export function parseSummaryBlock(text: string): SummaryBlock | null {
  return parseEventLine(text)?.type === 'SUMMARY'
    ? (parseEventLine(text) as Extract<ProtocolEvent, { type: 'SUMMARY' }>).payload
    : null
}

export function isSessionComplete(text: string): boolean {
  const event = parseEventLine(text)
  return event?.type === 'SUMMARY'
}
