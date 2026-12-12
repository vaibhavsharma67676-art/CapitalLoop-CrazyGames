import {
  BOT_DIFFICULTIES,
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  ROOM_CODE_LENGTH,
  type BotDifficulty,
  type GameSpeed,
  type MapId,
  type MatchmakingPreferences,
  type MatchmakingStatusPayload,
  type RoomSessionCredentials,
} from '@capitalloop/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { CapitalLoopLogo } from '../assets/CapitalLoopLogo';
import { AudioControlPopover } from '../components/AudioControlPopover';
import { BoardSelectorCards } from '../components/BoardSelectorCards';
import type { InfoModalTab } from '../modals/AboutLegalModal';
import type { ClientUser } from '../services/authApi';
import { getCrazyGamesInviteRoomCode } from '../services/crazyGamesSdk';
import { loadNickname } from '../services/sessionStorage';
import type { ThemeMode } from '../types/theme';

type HomeModeTab = 'bots' | 'match' | 'friends';

interface PublicAppConfig {
  matchmakingEnabled: boolean;
}

interface HomeScreenProps {
  initialJoinCode?: string;
  isConnected: boolean;
  isBusy: boolean;
  savedReconnectCreds: RoomSessionCredentials | null;
  matchmakingStatus: MatchmakingStatusPayload | null;
  publicConfig: PublicAppConfig;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  authUser: ClientUser | null;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onOpenHowToPlay: () => void;
  onOpenRulesPage: () => void;
  onLogout: () => void;
  onCreateRoom: (
    nickname: string,
    options?: {
      bots?: Array<{ difficulty: BotDifficulty; nickname?: string }>;
      autoStart?: boolean;
    },
  ) => Promise<boolean>;
  onJoinRoom: (roomCode: string, nickname: string) => Promise<boolean>;
  onStartQuickMatch: (prefs: MatchmakingPreferences) => Promise<boolean>;
  onCancelQuickMatch: () => Promise<void>;
  onReconnect: (creds: RoomSessionCredentials) => Promise<boolean>;
  onOpenTheme: () => void;
  onOpenInfo: (tab?: InfoModalTab) => void;
}

function generateGuestNickname(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `Player${randomDigits}`;
}

function getInitialNickname(): string {
  const saved = loadNickname().trim();
  if (saved.length >= NICKNAME_MIN_LENGTH && saved.length <= NICKNAME_MAX_LENGTH) {
    return saved;
  }
  return generateGuestNickname();
}

function IconBot({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="16" height="12" x="4" y="8" rx="3" />
      <path d="M12 8V4" />
      <circle cx="12" cy="3" r="1" />
      <path d="M9 14h.01" />
      <path d="M15 14h.01" />
    </svg>
  );
}

function IconGlobe({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M12 3a13.5 13.5 0 0 0 0 18" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18" />
    </svg>
  );
}

function IconUsers({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconArrowRight({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function IconRules({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8" />
      <path d="M8 17h5" />
    </svg>
  );
}

function IconPalette({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6Z" />
    </svg>
  );
}

function IconSunMoon({ isLight, size = 15 }: { isLight: boolean; size?: number }) {
  return isLight ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

export function HomeScreen({
  initialJoinCode = '',
  isConnected,
  isBusy,
  savedReconnectCreds,
  matchmakingStatus,
  publicConfig,
  themeMode,
  onToggleTheme,
  onCreateRoom,
  onJoinRoom,
  onStartQuickMatch,
  onCancelQuickMatch,
  onReconnect,
  onOpenTheme,
  onOpenInfo,
}: HomeScreenProps) {
  const detectedInviteCode = (initialJoinCode || getCrazyGamesInviteRoomCode() || '')
    .trim()
    .toUpperCase()
    .slice(0, ROOM_CODE_LENGTH);

  const [mode, setMode] = useState<HomeModeTab>(() =>
    detectedInviteCode.length > 0 ? 'friends' : 'bots',
  );
  const [nickname, setNickname] = useState<string>(getInitialNickname);
  const [roomCode, setRoomCode] = useState<string>(detectedInviteCode);

  const [matchMapId, setMatchMapId] = useState<MapId>('classic-metro');
  const [matchSpeed, setMatchSpeed] = useState<GameSpeed>('NORMAL');
  const [matchTargetPlayers, setMatchTargetPlayers] = useState<number>(4);

  const [botCount, setBotCount] = useState<number>(3);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('MEDIUM');

  useEffect(() => {
    const incoming = (initialJoinCode || getCrazyGamesInviteRoomCode() || '')
      .trim()
      .toUpperCase()
      .slice(0, ROOM_CODE_LENGTH);
    if (incoming.length > 0) {
      setRoomCode(incoming);
      setMode('friends');
    }
  }, [initialJoinCode]);

  const trimmedNickname = nickname.trim();
  const validNickname =
    trimmedNickname.length >= NICKNAME_MIN_LENGTH &&
    trimmedNickname.length <= NICKNAME_MAX_LENGTH;
  const validCode = roomCode.trim().length === ROOM_CODE_LENGTH;
  const isSearching = matchmakingStatus?.status === 'SEARCHING';
  const isDark = themeMode === 'dark';

  // 1-Click Instant Start directly onto the live game board
  const handleQuickPlayBots = async () => {
    if (!validNickname || isBusy || !isConnected) return;
    const bots = Array.from({ length: botCount }).map(() => ({ difficulty: botDifficulty }));
    await onCreateRoom(trimmedNickname, { bots, autoStart: true });
  };

  // Optional Custom Lobby flow for players who want to customize board/teams/house rules
  const handleCustomLobbyBots = async () => {
    if (!validNickname || isBusy || !isConnected) return;
    const bots = Array.from({ length: botCount }).map(() => ({ difficulty: botDifficulty }));
    await onCreateRoom(trimmedNickname, { bots, autoStart: false });
  };

  const handleStartMatch = async () => {
    if (!validNickname || isBusy || isSearching || !isConnected) return;
    await onStartQuickMatch({
      nickname: trimmedNickname,
      mapId: matchMapId,
      gameSpeed: matchSpeed,
      targetPlayers: matchTargetPlayers,
    });
  };

  const handleCreatePrivate = async () => {
    if (!validNickname || isBusy || !isConnected) return;
    await onCreateRoom(trimmedNickname);
  };

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validNickname || !validCode || isBusy || !isConnected) return;
    await onJoinRoom(roomCode.trim().toUpperCase(), trimmedNickname);
  };

  return (
    <div
      className={`home-screen tw-home tw-mode-${themeMode}`}
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: isDark
          ? 'radial-gradient(circle at 18% 12%, rgba(124, 58, 237, 0.28), transparent 46%), radial-gradient(circle at 84% 82%, rgba(6, 182, 212, 0.2), transparent 45%), #0b0718'
          : undefined,
      }}
    >
      {/* COMPACT GAME TOP BAR */}
      <header
        role="banner"
        style={{
          width: '100%',
          maxWidth: 720,
          margin: '0 auto',
          padding: '12px 16px 4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <CapitalLoopLogo variant="compact" size={28} />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: '0.72rem',
              fontWeight: 600,
              background: isConnected
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(245, 158, 11, 0.16)',
              border: isConnected
                ? '1px solid rgba(16, 185, 129, 0.35)'
                : '1px solid rgba(245, 158, 11, 0.35)',
              color: isConnected ? '#34d399' : '#fbbf24',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: isConnected ? '#34d399' : '#fbbf24',
              }}
            />
            {isConnected ? 'Online' : 'Connecting...'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            className="tw-icon-circle"
            title="Game Rules"
            aria-label="Open Game Rules"
            onClick={() => onOpenInfo('rules')}
          >
            <IconRules />
          </button>
          <button
            type="button"
            className="tw-icon-circle"
            title="Customize Board Colors"
            aria-label="Customize Board Colors"
            onClick={onOpenTheme}
          >
            <IconPalette />
          </button>
          <button
            type="button"
            className="tw-icon-circle"
            title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            aria-label="Toggle theme"
            onClick={onToggleTheme}
          >
            <IconSunMoon isLight={!isDark} />
          </button>
          <AudioControlPopover />
        </div>
      </header>

      {/* DIRECT GAME MAIN MENU */}
      <main
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 580,
          margin: '0 auto',
          padding: '10px 16px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <div style={{ textAlign: 'center', padding: '0 4px' }}>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(1.45rem, 4.2vw, 2.05rem)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              background: isDark
                ? 'linear-gradient(135deg, #f8fafc 15%, #c4b5fd 60%, #22d3ee 100%)'
                : undefined,
              WebkitBackgroundClip: isDark ? 'text' : undefined,
              WebkitTextFillColor: isDark ? 'transparent' : undefined,
            }}
          >
            CapitalLoop
          </h1>
          <p
            style={{
              margin: '5px 0 0',
              fontSize: '0.86rem',
              opacity: 0.82,
            }}
          >
            Property-Trading Board Game · Smart AI Bots, Online Matches &amp; 2v2 Teams
          </p>
        </div>

        {/* MAIN PLAY STUDIO CARD */}
        <section
          id="home-mode-card"
          aria-label="Play CapitalLoop"
          className="panel-card tw-play-card"
          style={{
            padding: '16px 16px',
            borderRadius: 20,
            background: isDark ? 'rgba(18, 12, 38, 0.82)' : undefined,
            border: isDark ? '1px solid rgba(167, 139, 250, 0.28)' : undefined,
            backdropFilter: 'blur(16px)',
            boxShadow: isDark ? '0 20px 50px rgba(0, 0, 0, 0.45)' : undefined,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* GUEST NICKNAME + RECONNECT */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label className="setting-label" htmlFor="home-nickname">
                Guest Nickname
              </label>
              <input
                id="home-nickname"
                type="text"
                className="input-field"
                placeholder="Enter nickname (2–18 chars)"
                maxLength={NICKNAME_MAX_LENGTH}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </div>

            {savedReconnectCreds && (
              <button
                type="button"
                disabled={isBusy || !isConnected}
                onClick={() => void onReconnect(savedReconnectCreds)}
                style={{
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: 12,
                  border: '1px solid rgba(34, 211, 238, 0.45)',
                  background: 'rgba(6, 182, 212, 0.16)',
                  color: '#67e8f9',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: isBusy || !isConnected ? 'not-allowed' : 'pointer',
                }}
              >
                <IconArrowRight size={15} />
                <span>Rejoin Active Match ({savedReconnectCreds.roomCode})</span>
              </button>
            )}
          </div>

          {/* 3-MODE TABS: VS BOTS (FRONT) | PLAY ONLINE | FRIENDS */}
          <div
            className="tw-tabs"
            role="tablist"
            aria-label="Game modes"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'bots'}
              className={`tw-tab ${mode === 'bots' ? 'tw-tab--active' : ''}`}
              onClick={() => setMode('bots')}
              style={
                mode === 'bots'
                  ? {
                      background: 'linear-gradient(135deg, #7c3aed, #0891b2)',
                      color: '#ffffff',
                      borderColor: 'rgba(167, 139, 250, 0.65)',
                    }
                  : undefined
              }
            >
              <IconBot size={15} />
              <span>vs Bots</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'match'}
              className={`tw-tab ${mode === 'match' ? 'tw-tab--active' : ''}`}
              onClick={() => setMode('match')}
              style={
                mode === 'match'
                  ? {
                      background: 'linear-gradient(135deg, #d97706, #ea580c)',
                      color: '#ffffff',
                      borderColor: 'rgba(251, 191, 36, 0.65)',
                    }
                  : undefined
              }
            >
              <IconGlobe size={15} />
              <span>Online</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'friends'}
              className={`tw-tab ${mode === 'friends' ? 'tw-tab--active' : ''}`}
              onClick={() => setMode('friends')}
              style={
                mode === 'friends'
                  ? {
                      background: 'linear-gradient(135deg, #059669, #0891b2)',
                      color: '#ffffff',
                      borderColor: 'rgba(52, 211, 153, 0.65)',
                    }
                  : undefined
              }
            >
              <IconUsers size={15} />
              <span>Friends</span>
            </button>
          </div>

          {/* MODE 1: PLAY VS BOTS (1-CLICK INSTANT START) */}
          {mode === 'bots' && (
            <div className="tw-mode-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="tw-two-col">
                <div>
                  <label className="setting-label" htmlFor="bot-count" style={{ display: 'block', marginBottom: 5 }}>
                    AI Opponents
                  </label>
                  <select
                    id="bot-count"
                    className="select-field"
                    value={botCount}
                    onChange={(e) => setBotCount(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} AI Bot{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="setting-label" htmlFor="bot-diff" style={{ display: 'block', marginBottom: 5 }}>
                    Difficulty
                  </label>
                  <select
                    id="bot-diff"
                    className="select-field"
                    value={botDifficulty}
                    onChange={(e) => setBotDifficulty(e.target.value as BotDifficulty)}
                  >
                    {BOT_DIFFICULTIES.map((diff) => (
                      <option key={diff} value={diff}>
                        {diff.charAt(0) + diff.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handleQuickPlayBots()}
                style={{
                  width: '100%',
                  padding: '13px 20px',
                  borderRadius: 14,
                  border: '1px solid rgba(196, 181, 253, 0.45)',
                  background: 'linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.98rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  cursor: !validNickname || isBusy || !isConnected ? 'not-allowed' : 'pointer',
                  opacity: !validNickname || isBusy || !isConnected ? 0.55 : 1,
                  boxShadow: '0 10px 26px rgba(124, 58, 237, 0.35)',
                }}
              >
                <IconBot size={18} />
                <span>{isBusy ? 'Starting Match...' : 'Play Now vs Bots'}</span>
                <IconArrowRight size={16} />
              </button>

              <button
                type="button"
                className="tw-btn-ghost-pill"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handleCustomLobbyBots()}
                style={{
                  width: '100%',
                  padding: '8px 14px',
                  fontSize: '0.8rem',
                  opacity: !validNickname || isBusy || !isConnected ? 0.5 : 0.9,
                }}
              >
                Customize Board, Rules &amp; 2v2 Teams
              </button>
            </div>
          )}

          {/* MODE 2: PLAY ONLINE (AUTO-BOT FILL READY) */}
          {mode === 'match' && (
            <div className="tw-mode-panel" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {!publicConfig.matchmakingEnabled ? (
                <div className="tw-searching-box">
                  <p className="tw-helper-note">
                    Online matchmaking is currently unavailable. Jump into Play vs Bots or create a
                    Friends room.
                  </p>
                </div>
              ) : isSearching && matchmakingStatus ? (
                <div className="tw-searching-box">
                  <div className="tw-spinner" aria-hidden="true" />
                  <strong style={{ fontSize: '0.95rem' }}>Finding players...</strong>
                  <span className="tw-helper-note">
                    Found {matchmakingStatus.queueSize} / {matchmakingStatus.targetPlayers} players ·{' '}
                    {matchmakingStatus.gameSpeed === 'FAST' ? 'Fast' : 'Normal'} speed
                  </span>
                  <span className="tw-helper-note" style={{ opacity: 0.78, fontSize: '0.78rem' }}>
                    Smart AI bots join automatically if seats stay open
                  </span>
                  <button
                    type="button"
                    className="tw-btn-ghost-pill"
                    style={{ padding: '8px 18px', fontSize: '0.82rem', marginTop: 4 }}
                    onClick={() => void onCancelQuickMatch()}
                  >
                    Cancel Search
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <span className="setting-label" style={{ display: 'block', marginBottom: 7 }}>
                      Select Board
                    </span>
                    <BoardSelectorCards
                      selectedMapId={matchMapId}
                      compact
                      onSelect={setMatchMapId}
                    />
                  </div>

                  <div className="tw-two-col">
                    <div>
                      <label className="setting-label" htmlFor="mm-players" style={{ display: 'block', marginBottom: 5 }}>
                        Players
                      </label>
                      <select
                        id="mm-players"
                        className="select-field"
                        value={matchTargetPlayers}
                        onChange={(e) => setMatchTargetPlayers(Number(e.target.value))}
                      >
                        <option value={2}>2 Players</option>
                        <option value={3}>3 Players</option>
                        <option value={4}>4 Players</option>
                      </select>
                    </div>
                    <div>
                      <label className="setting-label" htmlFor="mm-speed" style={{ display: 'block', marginBottom: 5 }}>
                        Game Speed
                      </label>
                      <select
                        id="mm-speed"
                        className="select-field"
                        value={matchSpeed}
                        onChange={(e) => setMatchSpeed(e.target.value as GameSpeed)}
                      >
                        <option value="NORMAL">Normal</option>
                        <option value="FAST">Fast</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!validNickname || isBusy || !isConnected}
                    onClick={() => void handleStartMatch()}
                    style={{
                      width: '100%',
                      padding: '13px 20px',
                      borderRadius: 14,
                      border: '1px solid rgba(251, 191, 36, 0.45)',
                      background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.98rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      cursor: !validNickname || isBusy || !isConnected ? 'not-allowed' : 'pointer',
                      opacity: !validNickname || isBusy || !isConnected ? 0.55 : 1,
                      boxShadow: '0 10px 26px rgba(234, 88, 12, 0.32)',
                    }}
                  >
                    <IconGlobe size={17} />
                    <span>Find Online Match</span>
                    <IconArrowRight size={16} />
                  </button>
                </>
              )}
            </div>
          )}

          {/* MODE 3: PRIVATE FRIENDS ROOM */}
          {mode === 'friends' && (
            <div className="tw-mode-panel" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <button
                type="button"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handleCreatePrivate()}
                style={{
                  width: '100%',
                  padding: '13px 20px',
                  borderRadius: 14,
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  background: 'linear-gradient(135deg, #10b981 0%, #0891b2 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.96rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  cursor: !validNickname || isBusy || !isConnected ? 'not-allowed' : 'pointer',
                  opacity: !validNickname || isBusy || !isConnected ? 0.55 : 1,
                  boxShadow: '0 10px 26px rgba(16, 185, 129, 0.28)',
                }}
              >
                <IconUsers size={17} />
                <span>Create Private Room</span>
              </button>

              <div className="tw-divider">or join with room code</div>

              <form className="tw-join-row" onSubmit={(e) => void handleJoinSubmit(e)}>
                <input
                  type="text"
                  className="input-field"
                  placeholder="5-CHAR"
                  maxLength={ROOM_CODE_LENGTH}
                  value={roomCode}
                  onChange={(e) =>
                    setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  aria-label="5-character private room code"
                />
                <button
                  type="submit"
                  className="tw-btn-ghost-pill"
                  style={{
                    padding: '0 22px',
                    whiteSpace: 'nowrap',
                    borderColor: 'rgba(34, 211, 238, 0.5)',
                    color: isDark ? '#67e8f9' : undefined,
                  }}
                  disabled={!validNickname || !validCode || isBusy || !isConnected}
                >
                  Join Room
                </button>
              </form>
            </div>
          )}
        </section>

        {/* NON-BLOCKING PRIVACY & RULES INFO BAR */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontSize: '0.74rem',
            opacity: 0.78,
          }}
        >
          <span>Instant Guest Play · Fair Server Dice</span>
          <span aria-hidden="true">•</span>
          <button
            type="button"
            onClick={() => onOpenInfo('rules')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'inherit',
              textDecoration: 'underline',
              cursor: 'pointer',
              fontSize: 'inherit',
            }}
          >
            Rules
          </button>
          <button
            type="button"
            onClick={() => onOpenInfo('privacy')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'inherit',
              textDecoration: 'underline',
              cursor: 'pointer',
              fontSize: 'inherit',
            }}
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onOpenInfo('terms')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'inherit',
              textDecoration: 'underline',
              cursor: 'pointer',
              fontSize: 'inherit',
            }}
          >
            Terms
          </button>
        </div>
      </main>
    </div>
  );
}
