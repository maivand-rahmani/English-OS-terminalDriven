import type { ReactNode } from 'react'
import { ThemeProvider } from '@tui/framework'
import { NavigationProvider, useNavigation } from '@tui/framework'
import { AppShell, TopBar, StatusBar, ScreenRenderer } from '@tui/framework'
import type { ScreenRegistry } from '@tui/framework'

export interface TuiAppProps {
  registry: ScreenRegistry
  defaultScreen?: string
}

function AppShellWithNav() {
  const { currentScreen } = useNavigation()

  return (
    <AppShell
      topBar={
        <TopBar appName="English OS" screenTitle={currentScreen.title} />
      }
      statusBar={
        <StatusBar
          mode="normal"
          shortcuts={[
            { keys: 'q', description: 'Quit', scope: 'navigation' },
          ]}
        />
      }
    >
      <ScreenRenderer />
    </AppShell>
  )
}

function ModalOverlay() {
  const { isModalOpen, currentModal } = useNavigation()
  if (!isModalOpen || !currentModal) return null
  return <>{currentModal.component()}</>
}

export function TuiApp({
  registry,
  defaultScreen = 'dashboard',
}: TuiAppProps): ReactNode {
  return (
    <ThemeProvider>
      <NavigationProvider registry={registry} defaultScreen={defaultScreen}>
        <AppShellWithNav />
        <ModalOverlay />
      </NavigationProvider>
    </ThemeProvider>
  )
}
