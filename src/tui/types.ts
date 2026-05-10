export type ScreenId =
  | 'dashboard'
  | 'plan'
  | 'lessons'
  | 'lessonDetail'
  | 'speak'
  | 'write'
  | 'stats'
  | 'review'
  | 'log'
  | 'config'
  | 'terminal'

export type FocusScope = 'navigation' | 'list' | 'command' | 'modal' | 'textinput'

export interface ThemeTokens {
  colors: {
    text: { primary: string; secondary: string; muted: string; inverse: string }
    status: { success: string; warning: string; error: string; info: string }
    focus: { ring: string; active: string; selected: string }
    surface: { base: string; elevated: string; overlay: string }
    border: { default: string; focus: string; error: string }
  }
  spacing: Record<string, number>
  typography: Record<string, string>
  borderStyles: Record<string, string>
}

export interface KeyboardShortcut {
  keys: string
  description: string
  scope: FocusScope
}
