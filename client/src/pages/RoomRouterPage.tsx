import { useEffect, useRef } from 'react';
import { ConnectionBanner } from '../components/ConnectionBanner';
import type { AuthController } from '../hooks/useAuth';
import type { GameSessionController } from '../hooks/useGameSession';
import type { InfoModalTab } from '../modals/AboutLegalModal';
import { QuickMatchSetupModal } from '../modals/QuickMatchSetupModal';
import { GameScreen } from '../screens/GameScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LobbyScreen } from '../screens/LobbyScreen';
import {
  getCrazyGamesInviteRoomCode,
  hideCrazyGamesInviteButton,
  sdkGameplayStop,
} from '../services/crazyGamesSdk';
import { resetSeoMetaToHome } from '../services/seo';
import type { ThemeMode } from '../types/theme';

interface RoomRouterPageProps {
  session: GameSessionController;
  auth: AuthController;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onOpenTheme: () => void;
  onOpenInfo: (tab?: InfoModalTab) => void;
}

function noop(): void {
  // Disabled on CrazyGames build (direct guest play only).
}

function detectInitialJoinCode(): string {
  const fromSdkOrQuery = getCrazyGamesInviteRoomCode();
  if (fromSdkOrQuery) {
    return fromSdkOrQuery;
  }

  if (typeof window !== 'undefined') {
    const pathMatch = window.location.pathname.match(/\/(?:join|room)\/([A-Za-z0-9]{5})$/i);
    if (pathMatch && pathMatch[1]) {
      return pathMatch[1].toUpperCase();
    }
  }

  return '';
}

/**
 * CrazyGames top-level game router.
 * Always enters directly into the game menu or active room without website sub-pages or login walls.
 */
export function RoomRouterPage({
  session,
  auth: _auth,
  themeMode,
  onToggleTheme,
  onOpenTheme,
  onOpenInfo,
}: RoomRouterPageProps) {
  const { room, credentials } = session;
  const inRoom = Boolean(room && credentials);
  const inLobby = Boolean(
    room && credentials && (room.status === 'LOBBY' || !room.gameState) && room.status !== 'MATCH_SETUP',
  );
  const inActiveGame = Boolean(
    room && credentials && room.status !== 'MATCH_SETUP' && room.status !== 'LOBBY' && room.gameState,
  );

  const wasInRoomRef = useRef(false);

  useEffect(() => {
    resetSeoMetaToHome();
  }, []);

  useEffect(() => {
    if (inRoom && !wasInRoomRef.current) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    wasInRoomRef.current = inRoom;
  }, [inRoom]);

  // Safety sync: never leave CrazyGames gameplay active outside live matches
  useEffect(() => {
    if (!inActiveGame) {
      sdkGameplayStop();
    }
  }, [inActiveGame]);

  // Safety sync: hide floating CrazyGames invite button outside lobby
  useEffect(() => {
    if (!inLobby) {
      hideCrazyGamesInviteButton();
    }
  }, [inLobby]);

  // --- 1. Active room flow ---------------------------------------------------
  if (room && credentials) {
    if (room.status === 'MATCH_SETUP') {
      return (
        <QuickMatchSetupModal
          room={room}
          myPlayerId={credentials.playerId}
          onUpdateSettings={session.updateSettings}
          onSetReady={session.setReady}
          onStartGame={session.startGame}
          onLeaveRoom={session.leaveRoom}
        />
      );
    }

    if (room.status === 'LOBBY' || !room.gameState) {
      return (
        <LobbyScreen
          room={room}
          myPlayerId={credentials.playerId}
          themeMode={themeMode}
          onToggleTheme={onToggleTheme}
          onSetReady={session.setReady}
          onUpdateProfile={session.updateProfile}
          onUpdateSettings={session.updateSettings}
          onToggleLock={session.toggleLock}
          onKickPlayer={session.kickPlayer}
          onAssignTeam={session.assignTeam}
          onAddBot={session.addBot}
          onRemoveBot={session.removeBot}
          onUpdateBotDifficulty={session.updateBotDifficulty}
          onStartGame={session.startGame}
          onLeaveRoom={session.leaveRoom}
          onSendChat={session.sendChat}
          onOpenTheme={onOpenTheme}
          onOpenInfo={onOpenInfo}
          onCopied={(label) => session.pushToast('success', label)}
        />
      );
    }

    return (
      <GameScreen
        room={room}
        gameState={room.gameState}
        myPlayerId={credentials.playerId}
        isRollingDice={session.isRollingDice}
        themeMode={themeMode}
        tradeBanner={session.tradeBanner}
        vacationNotice={session.vacationNotice}
        onDismissTradeBanner={session.dismissTradeBanner}
        onDismissVacationNotice={session.dismissVacationNotice}
        onToggleTheme={onToggleTheme}
        onAction={session.sendGameAction}
        onSendChat={session.sendChat}
        onReturnToLobby={session.returnToLobby}
        onLeaveRoom={session.leaveRoom}
        onKickPlayer={session.kickPlayer}
        onOpenTheme={onOpenTheme}
        onOpenInfo={onOpenInfo}
        onCopied={(label) => session.pushToast('success', label)}
      />
    );
  }

  // --- 2. Direct Game Main Menu (Guest Play + Play vs Bots + Online + Friends)
  return (
    <HomeScreen
      initialJoinCode={detectInitialJoinCode()}
      isConnected={session.isConnected}
      isBusy={session.isBusy}
      savedReconnectCreds={session.savedReconnectCreds}
      matchmakingStatus={session.matchmakingStatus}
      publicConfig={session.publicConfig}
      themeMode={themeMode}
      onToggleTheme={onToggleTheme}
      authUser={null}
      onOpenLogin={noop}
      onOpenProfile={noop}
      onOpenLeaderboard={noop}
      onOpenHowToPlay={() => onOpenInfo('guide')}
      onOpenRulesPage={() => onOpenInfo('rules')}
      onLogout={noop}
      onCreateRoom={session.createPrivateRoom}
      onJoinRoom={session.joinPrivateRoom}
      onStartQuickMatch={session.startQuickMatch}
      onCancelQuickMatch={session.cancelQuickMatch}
      onReconnect={session.reconnectRoom}
      onOpenTheme={onOpenTheme}
      onOpenInfo={onOpenInfo}
    />
  );
}

/** Graceful disconnect/reconnection banner (global, outside routed pages). */
export function ConnectionStatusBanner({ isConnected }: { isConnected: boolean }) {
  return <ConnectionBanner isConnected={isConnected} />;
}
