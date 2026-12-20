import { useEffect, useMemo, useRef } from 'react';
import { ConnectionBanner } from '../components/ConnectionBanner';
import type { GameSessionController } from '../hooks/useGameSession';
import type { GraphicsQualityController } from '../hooks/useGraphicsQuality';
import type { InfoModalTab } from '../modals/AboutLegalModal';
import { QuickMatchSetupModal } from '../modals/QuickMatchSetupModal';
import { GameScreen } from '../screens/GameScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LobbyScreen } from '../screens/LobbyScreen';
import {
  cgClearAllBanners,
  cgGameplayStart,
  cgGameplayStop,
  cgGetInviteRoomId,
  cgIsInstantMultiplayer,
} from '../services/crazyGamesSdk';
import type { ThemeMode } from '../types/theme';

interface RoomRouterPageProps {
  session: GameSessionController;
  sdkReady: boolean;
  graphics: GraphicsQualityController;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onOpenTheme: () => void;
  onOpenInfo: (tab?: InfoModalTab) => void;
}

export function RoomRouterPage({
  session,
  sdkReady,
  graphics,
  themeMode,
  onToggleTheme,
  onOpenTheme,
  onOpenInfo,
}: RoomRouterPageProps) {
  const { room, credentials } = session;

  const initialJoinCode = useMemo(() => cgGetInviteRoomId(), [sdkReady]);
  const isInstantMultiplayer = useMemo(() => cgIsInstantMultiplayer(), [sdkReady]);

  const wasInRoomRef = useRef(false);
  useEffect(() => {
    const inRoom = Boolean(room && credentials);
    if (inRoom && !wasInRoomRef.current) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    wasInRoomRef.current = inRoom;
  }, [room, credentials]);

  // Official CrazyGames SDK gameplay lifecycle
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
      cgClearAllBanners();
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
        graphics={graphics}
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

  // --- 2. Premium 3D Tabletop Studio Main Menu ---
  return (
    <HomeScreen
      initialJoinCode={initialJoinCode}
      isInstantMultiplayer={isInstantMultiplayer}
      sdkReady={sdkReady}
      graphics={graphics}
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
