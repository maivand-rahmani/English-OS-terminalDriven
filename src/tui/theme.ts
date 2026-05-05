// Theme constants for English OS terminal UI
// Colors follow the design spec: green=success, yellow=warning, red=mistake, cyan=focus, blue=info, gray=secondary

export const theme = {
  success: 'green',
  warning: 'yellow',
  error: 'red',
  focus: 'cyan',
  info: 'blue',
  secondary: 'gray',
  primary: 'white',
} as const

export const borders = {
  single: '─',
  double: '═',
  header: '─',
} as const
