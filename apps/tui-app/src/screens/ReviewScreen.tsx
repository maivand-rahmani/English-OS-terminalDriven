import React from 'react'
import { Box, Text } from 'ink'
import { Panel, Badge, EmptyState, useTheme } from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'
import type { Mistake, MistakePattern } from '../types.js'

type Severity = 'high' | 'medium' | 'low'

function severityVariant(severity: Severity): 'error' | 'warning' | 'success' {
  if (severity === 'high') return 'error'
  if (severity === 'medium') return 'warning'
  return 'success'
}

function severityLabel(severity: Severity): string {
  if (severity === 'high') return 'high'
  if (severity === 'medium') return 'med'
  return 'low'
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const year = d.getFullYear()
  return `${month}/${day}/${year}`
}

function NoProfileState() {
  return (
    <Box flexDirection="column">
      <EmptyState
        title="No Review Data"
        description="Create a profile to start tracking mistakes"
        hint="Use eng start to begin your first session."
      />
    </Box>
  )
}

export function ReviewScreen() {
  const { profile, mistakes, mistakePatterns } = useAppData()
  const theme = useTheme()

  if (!profile) {
    return <NoProfileState />
  }

  const unresolved = mistakes
    .filter((m) => !m.resolved)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  const highCount = unresolved.filter((m) => m.severity === 'high').length
  const medCount = unresolved.filter((m) => m.severity === 'medium').length
  const lowCount = unresolved.filter((m) => m.severity === 'low').length
  const totalUnresolved = unresolved.length

  const topPatterns = mistakePatterns.slice(0, 3)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>Review</Text>
          <Text color={theme.colors.text.secondary}>Due for review</Text>
        </Box>
        <Text color={theme.colors.text.secondary}>
          {profile.displayName} - {totalUnresolved} items due
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Panel title="Review Summary">
          <Box flexDirection="column">
            <Box columnGap={2}>
              <Text>
                Total due: <Text color={theme.colors.focus.active}>{totalUnresolved} items</Text>
              </Text>
            </Box>
            <Box columnGap={2} marginTop={1}>
              <Text>
                <Badge variant="error">{highCount} high</Badge>
              </Text>
              <Text>
                <Badge variant="warning">{medCount} medium</Badge>
              </Text>
              <Text>
                <Badge variant="success">{lowCount} low</Badge>
              </Text>
            </Box>
            {topPatterns.length > 0 && (
              <Box flexDirection="column" marginTop={1}>
                <Text bold>Top Patterns</Text>
                {topPatterns.map((p) => (
                  <Box key={p.pattern} columnGap={1}>
                    <Text color={theme.colors.text.secondary}>{p.pattern}</Text>
                    <Text color={theme.colors.text.secondary}>({p.count}x)</Text>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Panel>
      </Box>

      <Box marginBottom={1}>
        <Panel title="Due Mistakes">
          {unresolved.length === 0 ? (
            <Text color={theme.colors.text.secondary}>No items due for review</Text>
          ) : (
            <Box flexDirection="column">
              {unresolved.map((m, i) => (
                <Box key={m.id} columnGap={2}>
                  <Text color={theme.colors.text.secondary}>{String(i + 1).padStart(2)}.</Text>
                  <Text>{m.original}</Text>
                  <Text color={theme.colors.text.secondary}>→ {m.correction}</Text>
                  <Badge variant={severityVariant(m.severity)}>{severityLabel(m.severity)}</Badge>
                  <Text color={theme.colors.text.secondary}>{m.track}</Text>
                  <Text color={theme.colors.text.secondary}>{formatDate(m.date)}</Text>
                </Box>
              ))}
            </Box>
          )}
        </Panel>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [↑↓] Select mistake  [Enter] Practice  [R] Refresh  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
