import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Box, Text } from 'ink'
import {
  Badge,
  EmptyState,
  ListSelect,
  Panel,
  type RunningProcess,
  useTheme,
} from 'runeframe'
import {
  useRegisterActions,
  useShellSuspension,
  type Action,
} from 'runeframe'
import { createCliProcessRunner } from '../commandRunner.js'
import { useAppData } from '../context/index.js'
import type { AvailableContentPackInfo, ContentPackInfo } from '../types.js'

type PacksTab = 'installed' | 'available'

function levelVariant(_level: string): 'info' | 'success' | 'warning' | 'error' | 'neutral' {
  return 'info'
}

function trackLabel(track: string): string {
  return track.charAt(0).toUpperCase() + track.slice(1)
}

function PackDetails({ pack }: { pack: ContentPackInfo | AvailableContentPackInfo }) {
  const theme = useTheme()

  return (
    <Box flexDirection="column">
      {pack.description ? (
        <Text color={theme.colors.text.secondary}>{pack.description}</Text>
      ) : null}

      <Box marginTop={1} columnGap={1}>
        <Text bold>Levels: </Text>
        {pack.levels.length > 0 ? (
          pack.levels.map((level) => (
            <Badge key={level} variant={levelVariant(level)} compact>
              {level}
            </Badge>
          ))
        ) : (
          <Text color={theme.colors.text.secondary}>none</Text>
        )}
      </Box>

      <Box marginTop={1} columnGap={1}>
        <Text bold>Tracks: </Text>
        {pack.tracks.length > 0 ? (
          pack.tracks.map((track) => (
            <Badge key={track} variant="info" compact>
              {trackLabel(track)}
            </Badge>
          ))
        ) : (
          <Text color={theme.colors.text.secondary}>none</Text>
        )}
      </Box>

      <Box marginTop={1}>
        <Text>
          <Text bold>{pack.lessonCount}</Text>
          <Text color={theme.colors.text.secondary}>
            {' lesson'}{pack.lessonCount === 1 ? '' : 's'}
          </Text>
        </Text>
      </Box>
    </Box>
  )
}

function InstalledPackCard({ pack }: { pack: ContentPackInfo }) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Panel title={`${pack.name}  v${pack.version}`}>
        <PackDetails pack={pack} />
      </Panel>
    </Box>
  )
}

function NoInstalledPacksState() {
  return (
    <EmptyState
      title="No content packs installed"
      description="Open Available Packs and install one with Enter."
      hint='Press [A] to see bundled packs.'
    />
  )
}

function AvailablePackList({
  packs,
  onSelect,
  initialFocusIndex,
}: {
  packs: AvailableContentPackInfo[]
  onSelect: (packId: string) => void
  initialFocusIndex: number
}) {
  if (packs.length === 0) {
    return (
      <EmptyState
        title="No bundled packs found"
        description="There are no bundled packs available in this build."
        hint='Use ":" and type: eng content import <path-to-pack>'
      />
    )
  }

  return (
    <Panel title="Available Packs">
      <ListSelect
        items={packs.map((pack, index) => ({
          value: pack.packId,
          label: `[${index + 1}] ${pack.name} v${pack.version} · ${pack.lessonCount} lessons${pack.installed ? ' · installed' : ' · available'}`,
        }))}
        onSelect={onSelect}
        initialFocus={initialFocusIndex}
      />
    </Panel>
  )
}

export function ContentPacksScreen() {
  const {
    profile,
    packs = [],
    availablePacks = [],
    dataDir,
    refreshAppData,
  } = useAppData()
  const theme = useTheme()
  const [tab, setTab] = useState<PacksTab>(() => (
    packs.length === 0 && availablePacks.length > 0 ? 'available' : 'installed'
  ))
  const [selectedAvailableId, setSelectedAvailableId] = useState<string | null>(null)
  const [installStatus, setInstallStatus] = useState<string | null>(null)
  const [isInstalling, setIsInstalling] = useState(false)
  const processRef = useRef<RunningProcess | null>(null)
  const isInstallingRef = useRef(false)
  const { suspend, restore } = useShellSuspension()

  const sortedPacks = useMemo(() => [...packs].sort((a, b) => a.name.localeCompare(b.name)), [packs])
  const sortedAvailablePacks = useMemo(
    () => [...availablePacks].sort((a, b) => a.name.localeCompare(b.name)),
    [availablePacks],
  )
  const totalLessons = sortedPacks.reduce((sum, pack) => sum + pack.lessonCount, 0)
  const selectedAvailablePack = sortedAvailablePacks.find((pack) => pack.packId === selectedAvailableId) ?? sortedAvailablePacks[0] ?? null
  const selectedAvailableIndex = selectedAvailablePack
    ? sortedAvailablePacks.findIndex((p) => p.packId === selectedAvailablePack.packId)
    : 0

  useEffect(() => {
    if (!selectedAvailablePack && sortedAvailablePacks.length > 0) {
      setSelectedAvailableId(sortedAvailablePacks[0].packId)
    }
  }, [selectedAvailablePack, sortedAvailablePacks])

  useEffect(() => () => {
    if (processRef.current) {
      try { processRef.current.kill() } catch { /* noop */ }
    }
    restore()
  }, [restore])

  const handleInstall = (packId: string) => {
    if (isInstallingRef.current) return
    isInstallingRef.current = true

    const pack = sortedAvailablePacks.find((p) => p.packId === packId) ?? selectedAvailablePack
    if (!pack) return

    suspend()
    const runner = createCliProcessRunner(dataDir)
    const proc = runner.spawn(`content install ${pack.packId}`)
    processRef.current = proc
    setIsInstalling(true)
    setInstallStatus(`Installing ${pack.name}...`)
    proc.onExit(async (code) => {
      processRef.current = null
      setIsInstalling(false)
      isInstallingRef.current = false
      restore()
      if (code === 0) {
        setInstallStatus(`${pack.name} installed.`)
        await refreshAppData?.()
      } else {
        setInstallStatus(`Failed to install ${pack.name}.`)
      }
    })
  }

  const tabActions = useMemo<Action[]>(() => [
    {
      id: 'packs-tab-available',
      label: 'Available packs tab',
      keys: ['a'],
      handler: () => setTab('available'),
      scope: 'navigation',
      category: 'content-packs',
    },
    {
      id: 'packs-tab-installed',
      label: 'Installed packs tab',
      keys: ['i'],
      handler: () => setTab('installed'),
      scope: 'navigation',
      category: 'content-packs',
    },
  ], [])
  useRegisterActions(tabActions)

  if (!profile) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <EmptyState
          title="Create a profile to manage content packs"
          description="Profiles track your learning data and content packs. Create one first."
          hint="Press Enter to run eng start and create your profile."
        />
      </Box>
    )
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between" marginBottom={1}>
        <Text bold>Content Packs</Text>
        <Text color={theme.colors.text.secondary}>
          {sortedPacks.length} installed {'\u00B7 '} {sortedAvailablePacks.length} available
        </Text>
      </Box>

      <Box marginBottom={1} columnGap={2}>
        <Text color={tab === 'installed' ? theme.colors.focus.active : theme.colors.text.secondary}>
          {tab === 'installed' ? '[Installed]' : ' Installed '}
        </Text>
        <Text color={tab === 'available' ? theme.colors.focus.active : theme.colors.text.secondary}>
          {tab === 'available' ? '[Available]' : ' Available '}
        </Text>
      </Box>

      {tab === 'installed' ? (
        sortedPacks.length === 0 ? (
          <NoInstalledPacksState />
        ) : (
          <Box flexDirection="column">
            <Box marginBottom={1}>
              <Text color={theme.colors.text.secondary}>
                {sortedPacks.length} pack{sortedPacks.length === 1 ? '' : 's'} · {totalLessons} lesson{totalLessons === 1 ? '' : 's'}
              </Text>
            </Box>
            {sortedPacks.map((pack) => (
              <InstalledPackCard key={pack.packId} pack={pack} />
            ))}
          </Box>
        )
      ) : (
        <Box flexDirection="column">
          <AvailablePackList
            packs={sortedAvailablePacks}
            onSelect={handleInstall}
            initialFocusIndex={selectedAvailableIndex}
          />

          {selectedAvailablePack ? (
            <Box marginTop={1}>
              <Panel title={`${selectedAvailablePack.name}  v${selectedAvailablePack.version}`}>
                <PackDetails pack={selectedAvailablePack} />
              </Panel>
            </Box>
          ) : null}
        </Box>
      )}

      {installStatus ? (
        <Box marginTop={1}>
          <Text color={isInstalling ? theme.colors.status.warning : theme.colors.status.success}>
            {installStatus}
          </Text>
        </Box>
      ) : null}

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          {tab === 'available'
            ? '[I/A] Switch tab  [↑↓] Select pack  [Enter] Install'
            : '[I/A] Switch tab'}
        </Text>
      </Box>
    </Box>
  )
}
