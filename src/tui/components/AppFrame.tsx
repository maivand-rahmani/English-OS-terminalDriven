import type { ReactNode } from 'react'
import { Box, Text, useWindowSize } from 'ink'
import { theme } from '../theme.js'

interface AppFrameProps {
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function AppFrame({ header, footer, children }: AppFrameProps) {
  const { columns } = useWindowSize()
  const isWide = columns >= 100
  const padX = isWide ? 2 : 1

  return (
    <Box flexDirection="column" paddingX={padX} paddingY={1}>
      {header && (
        <Box flexDirection="column" marginBottom={1}>
          {header}
        </Box>
      )}
      <Box flexDirection={isWide ? 'row' : 'column'} gap={isWide ? 2 : 1}>
        {children}
      </Box>
      {footer && (
        <Box marginTop={1} borderStyle="single" borderColor={theme.secondary}>
          <Text>{footer}</Text>
        </Box>
      )}
    </Box>
  )
}
