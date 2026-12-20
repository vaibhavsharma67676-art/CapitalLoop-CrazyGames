import { useEffect, useMemo, useRef } from 'react';
import { ConnectionBanner } from '../components/ConnectionBanner';
import type { GameSessionController } from '../hooks/useGameSession';
import type { InfoModalTab } from '../modals/AboutLegalModal';
import { QuickMatchSetupModal } from '../modals/QuickMatchSetupModal';
import { GameScreen } from '../screens/GameScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LobbyScreen } from '../screens/LobbyScreen';
import {
  cgGameplayStart,
  cgGameplayStop,
  cgGetInviteRoomId,
  cgIsInstantMultiplayer,
} from '../services/crazyGamesSdk';
import type { ThemeMode } from '../types/theme';

interface RoomRouterPageProps {
  session: GameSessionController;
  sdkReady: boolean;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onOpenTheme: () => void;
  onOpenInfo: (tab?: InfoModalTab) => void;
}

export function RoomRouterPage({
  session,
  sdkReady,
  themeMode,
  onToggleTheme,
  onOpenTheme,
  onOpenInfo,
}: RoomRouterPageProps) {
  const { room, credentials } = session;

  const initialJoinCode = useMemo(() => cgGetInviteRoomId(), [sdkReady]);
  const isInstantMultiplayer = useMemo(() => cgIsInstantMultiplayer(), [sdkReady]);

  // Reset scroll to top cleanly when entering an active room
  const wasInRoomRef = useRef(false);
  useEffect(() => {
    const inRoom = Boolean(room && credentials);
    if (inRoom && !wasInRoomRef.current) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    wasInRoomRef.current = inRoom;
  }, [room, credentials]);

  // Official CrazyGames SDK gameplay lifecycle:
  // gameplayStart() ONLY during live match, gameplayStop() on lobby/menu/game-over
  const isLiveGameplay = Boolean(
    room &&
      credentials &&
      room.status !== 'LOBBY' &&
      room.status !== 'MATCH_SETUP' &&
      room.gameState &&
      room.gameState.phase !== 'GAME_OVER',
  );

  useEffect(() => {
    if (!sdkReady) return;
    if (isLiveGameplay) {
      cgGameplayStart();
    } else {
      cgGameplayStop();
    }
  }, [isLiveGameplay, sdkReady]);

  useEffect(() => {
    return () => {
      cgGameplayStop();
    };
  }, []);

  // --- 1. Active Room Flow ---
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

  // --- 2. Direct Game Lobby (Zero Website Landing Page) ---
  return (
    <HomeScreen
      initialJoinCode={initialJoinCode}
      isInstantMultiplayer={isInstantMultiplayer}
      isConnected={session.isConnected}
      isBusy={session.isBusy}
      savedReconnectCreds={session.savedReconnectCreds}
      matchmakingStatus={session.matchmakingStatus}
      publicConfig={session.publicConfig}
      themeMode={themeMode}
      onToggleTheme={onToggleTheme}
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
