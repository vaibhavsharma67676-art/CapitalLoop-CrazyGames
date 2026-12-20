import { useEffect, useState } from 'react';
import { ConnectionBanner } from './components/ConnectionBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeCustomizer } from './components/ThemeCustomizer';
import { ToastContainer } from './components/ToastContainer';
import { useGameSession } from './hooks/useGameSession';
import { useGraphicsQuality } from './hooks/useGraphicsQuality';
import { useTheme } from './hooks/useTheme';
import { AboutLegalModal, type InfoModalTab } from './modals/AboutLegalModal';
import { ModalShell } from './modals/ModalShell';
import { RoomRouterPage } from './pages/RoomRouterPage';
import {
  cgLoadingStart,
  cgLoadingStop,
  initCrazyGamesSdk,
} from './services/crazyGamesSdk';

export function App() {
  const session = useGameSession();
  const themeState = useTheme();
  const graphics = useGraphicsQuality();
  const [themeOpen, setThemeOpen] = useState(false);
  const [infoTab, setInfoTab] = useState<InfoModalTab | null>(null);
  const [sdkReady, setSdkReady] = useState(false);

  useEffect(() => {
    let active = true;
    void initCrazyGamesSdk().then(() => {
      if (!active) return;
      cgLoadingStart();
      setSdkReady(true);
      window.requestAnimationFrame(() => {
        cgLoadingStop();
      });
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ErrorBoundary>
      <ConnectionBanner isConnected={session.isConnected} />
      <RoomRouterPage
        session={session}
        sdkReady={sdkReady}
        graphics={graphics}
        themeMode={themeState.theme.mode}
        onToggleTheme={themeState.toggleMode}
        onOpenTheme={() => setThemeOpen(true)}
        onOpenInfo={(tab = 'rules') => setInfoTab(tab)}
      />

      {themeOpen && (
        <ModalShell
          title="Theme Customization"
          subtitle="Changes apply immediately across the board and save automatically"
          wide
          onClose={() => setThemeOpen(false)}
        >
          <ThemeCustomizer
            theme={themeState.theme}
            onSetMode={themeState.setMode}
            onApplyPreset={themeState.applyPreset}
            onUpdateField={themeState.updateField}
            onUpdateGroupColor={themeState.updateGroupColor}
            onReset={themeState.resetTheme}
          />
        </ModalShell>
      )}

      {infoTab && (
        <AboutLegalModal
          initialTab={infoTab}
          onClose={() => setInfoTab(null)}
        />
      )}

      <ToastContainer toasts={session.toasts} onDismiss={session.dismissToast} />
    </ErrorBoundary>
  );
}

export default App;
