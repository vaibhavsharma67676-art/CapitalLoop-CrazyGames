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
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CapitalLoopLogo } from '../assets/CapitalLoopLogo';
import { AudioControlPopover } from '../components/AudioControlPopover';
import { BoardSelectorCards } from '../components/BoardSelectorCards';
import type { InfoModalTab } from '../modals/AboutLegalModal';
import { cgGetGuestDisplayName } from '../services/crazyGamesSdk';
import { loadNickname } from '../services/sessionStorage';
import type { ThemeMode } from '../types/theme';
import '../styles/cg-lobby.css';

type LobbyModeTab = 'bots' | 'online' | 'friends';

interface PublicAppConfig {
  matchmakingEnabled: boolean;
}

interface HomeScreenProps {
  initialJoinCode?: string;
  isInstantMultiplayer?: boolean;
  isConnected: boolean;
  isBusy: boolean;
  savedReconnectCreds: RoomSessionCredentials | null;
  matchmakingStatus: MatchmakingStatusPayload | null;
  publicConfig: PublicAppConfig;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onCreateRoom: (
    nickname: string,
    options?: { bots?: Array<{ difficulty: BotDifficulty; nickname?: string }> },
  ) => Promise<boolean>;
  onJoinRoom: (roomCode: string, nickname: string) => Promise<boolean>;
  onStartQuickMatch: (prefs: MatchmakingPreferences) => Promise<boolean>;
  onCancelQuickMatch: () => Promise<void>;
  onReconnect: (creds: RoomSessionCredentials) => Promise<boolean>;
  onOpenTheme: () => void;
  onOpenInfo: (tab?: InfoModalTab) => void;
}

function generateGuestNickname(): string {
  const suffix = Math.floor(100 + Math.random() * 900);
  return `Tycoon${suffix}`;
}

function IconPlay({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l11-6.86a1 1 0 0 0 0-1.7l-11-6.86A1 1 0 0 0 8 5.14Z" />
    </svg>
  );
}

function IconBot({ size = 15 }: { size?: number }) {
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

function IconGlobe({ size = 15 }: { size?: number }) {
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

function IconUsers({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconRules({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function IconPalette({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  isInstantMultiplayer = false,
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
  const [mode, setMode] = useState<LobbyModeTab>(() =>
    initialJoinCode ? 'friends' : isInstantMultiplayer ? 'friends' : 'bots',
  );
  const [nickname, setNickname] = useState<string>(() => {
    const saved = loadNickname().trim();
    return saved.length >= NICKNAME_MIN_LENGTH ? saved : generateGuestNickname();
  });
  const [roomCode, setRoomCode] = useState<string>(initialJoinCode.toUpperCase());

  // Solo vs Bots settings
  const [botCount, setBotCount] = useState<number>(3);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('MEDIUM');

  // Online Matchmaking settings
  const [matchMapId, setMatchMapId] = useState<MapId>('classic-metro');
  const [matchSpeed, setMatchSpeed] = useState<GameSpeed>('FAST');
  const [matchTargetPlayers, setMatchTargetPlayers] = useState<number>(4);

  const autoTriggeredRef = useRef(false);

  // Sync CrazyGames display name if user hasn't customized one
  useEffect(() => {
    let active = true;
    void cgGetGuestDisplayName().then((cgName) => {
      if (!active || !cgName) return;
      if (!loadNickname().trim()) {
        setNickname(cgName);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Switch to Friends tab automatically if invite link param resolves after SDK init
  useEffect(() => {
    if (initialJoinCode) {
      setRoomCode(initialJoinCode.toUpperCase());
      setMode('friends');
    }
  }, [initialJoinCode]);

  // Support CrazyGames Instant Multiplayer launch directly into a private room
  useEffect(() => {
    if (
      isInstantMultiplayer &&
      !initialJoinCode &&
      isConnected &&
      !isBusy &&
      !autoTriggeredRef.current
    ) {
      autoTriggeredRef.current = true;
      const safeName = nickname.trim().length >= NICKNAME_MIN_LENGTH ? nickname.trim() : generateGuestNickname();
      void onCreateRoom(safeName);
    }
  }, [isInstantMultiplayer, initialJoinCode, isConnected, isBusy, nickname, onCreateRoom]);

  const trimmedNickname = nickname.trim();
  const validNickname =
    trimmedNickname.length >= NICKNAME_MIN_LENGTH &&
    trimmedNickname.length <= NICKNAME_MAX_LENGTH;
  const validCode = roomCode.trim().length === ROOM_CODE_LENGTH;
  const isSearching = matchmakingStatus?.status === 'SEARCHING';

  const handlePlayVsBots = async () => {
    if (!validNickname || isBusy || !isConnected) return;
    const bots = Array.from({ length: botCount }).map(() => ({ difficulty: botDifficulty }));
    await onCreateRoom(trimmedNickname, { bots });
  };

  const handleQuickOnline = async () => {
    if (!validNickname || isBusy || !isConnected || isSearching) return;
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

  const handleJoinPrivate = async (e: FormEvent) => {
    e.preventDefault();
    if (!validNickname || !validCode || isBusy || !isConnected) return;
    await onJoinRoom(roomCode.trim().toUpperCase(), trimmedNickname);
  };

  return (
    <div className={`cg-lobby-root cg-theme-${themeMode}`}>
      {/* COMPACT ARCADE TOP BAR */}
      <header className="cg-topbar" role="banner">
        <div className="cg-brand-wrap">
          <CapitalLoopLogo variant="compact" size={26} />
          <span className={`cg-conn-pill ${isConnected ? 'is-online' : 'is-offline'}`}>
            <span className="cg-conn-dot" aria-hidden="true" />
            {isConnected ? 'Live' : 'Connecting...'}
          </span>
        </div>

        <div className="cg-topbar-actions">
          <button
            type="button"
            className="cg-icon-btn"
            onClick={() => onOpenInfo('rules')}
            title="Rules & How to Play"
            aria-label="Rules and How to Play"
          >
            <IconRules />
          </button>
          <button
            type="button"
            className="cg-icon-btn"
            onClick={onOpenTheme}
            title="Customize Board Colors"
            aria-label="Customize Board Colors"
          >
            <IconPalette />
          </button>
          <button
            type="button"
            className="cg-icon-btn"
            onClick={onToggleTheme}
            title={themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Light or Dark Theme"
          >
            <IconSunMoon isLight={themeMode === 'light'} />
          </button>
          <AudioControlPopover compact />
        </div>
      </header>

      {/* ZERO-SCROLL CENTERED LOBBY ARENA */}
      <main className="cg-lobby-stage">
        {/* LEFT HERO PANEL: 1-CLICK PLAY + GUEST IDENTITY */}
        <section className="cg-hero-panel" aria-label="Quick Start">
          <div className="cg-hero-copy">
            <span className="cg-eyebrow">3D Property Strategy Board Game</span>
            <h1 className="cg-title">
              Roll. Trade. <span>Rule the Board.</span>
            </h1>
            <p className="cg-subtitle">
              Jump straight into 3 themed boards with live auctions, smart AI rivals, 2v2 teams, and instant private rooms.
            </p>
          </div>

          <div className="cg-nickname-box">
            <label className="cg-field-label" htmlFor="cg-guest-nickname">
              Guest Nickname
            </label>
            <input
              id="cg-guest-nickname"
              type="text"
              className="cg-input"
              placeholder="Enter nickname (2–18 chars)"
              maxLength={NICKNAME_MAX_LENGTH}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          {/* 1-CLICK PRIMARY CTA */}
          <div className="cg-quick-actions">
            <button
              type="button"
              className="cg-btn-primary cg-btn-hero"
              disabled={!validNickname || isBusy || !isConnected}
              onClick={() => void handlePlayVsBots()}
            >
              <IconPlay size={17} />
              <span>{isBusy ? 'Starting Match...' : `Play Now (${botCount} AI Bots)`}</span>
            </button>

            <div className="cg-secondary-row">
              {publicConfig.matchmakingEnabled && (
                <button
                  type="button"
                  className="cg-btn-cyan"
                  disabled={!validNickname || isBusy || !isConnected || isSearching}
                  onClick={() => {
                    setMode('online');
                    void handleQuickOnline();
                  }}
                >
                  <IconGlobe size={15} />
                  <span>{isSearching ? 'Searching...' : 'Quick Online'}</span>
                </button>
              )}
              <button
                type="button"
                className="cg-btn-gold"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => setMode('friends')}
              >
                <IconUsers size={15} />
                <span>Play with Friends</span>
              </button>
            </div>
          </div>

          {savedReconnectCreds && (
            <button
              type="button"
              className="cg-reconnect-strip"
              disabled={isBusy || !isConnected}
              onClick={() => void onReconnect(savedReconnectCreds)}
            >
              <span>Rejoin Active Match ({savedReconnectCreds.roomCode}) →</span>
            </button>
          )}
        </section>

        {/* RIGHT MODE PANEL: CUSTOMIZE BOTS / ONLINE / FRIENDS */}
        <section className="cg-mode-panel" aria-label="Game Modes">
          <div className="cg-tabs" role="tablist" aria-label="Choose game mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'bots'}
              className={`cg-tab ${mode === 'bots' ? 'is-active' : ''}`}
              onClick={() => setMode('bots')}
            >
              <IconBot size={14} />
              <span>vs Bots</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'online'}
              className={`cg-tab ${mode === 'online' ? 'is-active' : ''}`}
              onClick={() => setMode('online')}
            >
              <IconGlobe size={14} />
              <span>Online</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'friends'}
              className={`cg-tab ${mode === 'friends' ? 'is-active' : ''}`}
              onClick={() => setMode('friends')}
            >
              <IconUsers size={14} />
              <span>Friends</span>
            </button>
          </div>

          {/* TAB 1: SOLO VS BOTS */}
          {mode === 'bots' && (
            <div className="cg-tab-body">
              <div className="cg-grid-2">
                <div className="cg-field">
                  <label className="cg-field-label" htmlFor="cg-bot-count">
                    AI Rivals
                  </label>
                  <select
                    id="cg-bot-count"
                    className="cg-select"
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

                <div className="cg-field">
                  <label className="cg-field-label" htmlFor="cg-bot-diff">
                    Difficulty
                  </label>
                  <select
                    id="cg-bot-diff"
                    className="cg-select"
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

              <div className="cg-info-chips">
                <span className="cg-chip">3 Boards in Lobby</span>
                <span className="cg-chip">Smart Trades &amp; Auctions</span>
                <span className="cg-chip">Instant Start</span>
              </div>

              <button
                type="button"
                className="cg-btn-primary cg-btn-full"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handlePlayVsBots()}
              >
                <IconBot size={16} />
                <span>Start Bot Match</span>
              </button>
            </div>
          )}

          {/* TAB 2: PLAY ONLINE */}
          {mode === 'online' && (
            <div className="cg-tab-body">
              {!publicConfig.matchmakingEnabled ? (
                <div className="cg-status-box">
                  <p className="cg-muted">
                    Online queue is temporarily paused. Jump into Play vs Bots or create a Private Room!
                  </p>
                </div>
              ) : isSearching && matchmakingStatus ? (
                <div className="cg-status-box">
                  <div className="cg-spinner" aria-hidden="true" />
                  <strong>Finding Players...</strong>
                  <span className="cg-muted">
                    {matchmakingStatus.queueSize} / {matchmakingStatus.targetPlayers} joined · Smart bots auto-fill if needed
                  </span>
                  <button
                    type="button"
                    className="cg-btn-ghost"
                    onClick={() => void onCancelQuickMatch()}
                  >
                    Cancel Search
                  </button>
                </div>
              ) : (
                <>
                  <div className="cg-board-picker">
                    <span className="cg-field-label">Choose Board</span>
                    <BoardSelectorCards
                      selectedMapId={matchMapId}
                      compact
                      onSelect={setMatchMapId}
                    />
                  </div>

                  <div className="cg-grid-2">
                    <div className="cg-field">
                      <label className="cg-field-label" htmlFor="cg-mm-players">
                        Players
                      </label>
                      <select
                        id="cg-mm-players"
                        className="cg-select"
                        value={matchTargetPlayers}
                        onChange={(e) => setMatchTargetPlayers(Number(e.target.value))}
                      >
                        <option value={2}>2 Players</option>
                        <option value={3}>3 Players</option>
                        <option value={4}>4 Players</option>
                      </select>
                    </div>

                    <div className="cg-field">
                      <label className="cg-field-label" htmlFor="cg-mm-speed">
                        Pace
                      </label>
                      <select
                        id="cg-mm-speed"
                        className="cg-select"
                        value={matchSpeed}
                        onChange={(e) => setMatchSpeed(e.target.value as GameSpeed)}
                      >
                        <option value="FAST">Fast Match</option>
                        <option value="NORMAL">Normal</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="cg-btn-cyan cg-btn-full"
                    disabled={!validNickname || isBusy || !isConnected}
                    onClick={() => void handleQuickOnline()}
                  >
                    <IconGlobe size={16} />
                    <span>Find Online Match</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* TAB 3: PLAY WITH FRIENDS */}
          {mode === 'friends' && (
            <div className="cg-tab-body">
              <button
                type="button"
                className="cg-btn-gold cg-btn-full"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handleCreatePrivate()}
              >
                <IconUsers size={16} />
                <span>Create Private Room</span>
              </button>

              <div className="cg-divider">or join with room code</div>

              <form className="cg-join-form" onSubmit={(e) => void handleJoinPrivate(e)}>
                <input
                  type="text"
                  className="cg-input cg-code-input"
                  placeholder="5-CHAR"
                  maxLength={ROOM_CODE_LENGTH}
                  value={roomCode}
                  onChange={(e) =>
                    setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  aria-label="5-character room code"
                />
                <button
                  type="submit"
                  className="cg-btn-primary"
                  disabled={!validNickname || !validCode || isBusy || !isConnected}
                >
                  Join
                </button>
              </form>

              <p className="cg-muted cg-hint-line">
                Share the CrazyGames invite link from the room lobby so friends join in 1 click.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
