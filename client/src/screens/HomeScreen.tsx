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
import type { GraphicsQualityController } from '../hooks/useGraphicsQuality';
import type { InfoModalTab } from '../modals/AboutLegalModal';
import {
  cgClearBanner,
  cgGetGuestDisplayName,
  cgRequestResponsiveBanner,
} from '../services/crazyGamesSdk';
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
  sdkReady?: boolean;
  graphics: GraphicsQualityController;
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

interface BoardEditionCard {
  id: MapId;
  name: string;
  tagline: string;
  accent: string;
  trim: string;
  highlights: [string, string, string, string];
}

const BOARD_EDITIONS: readonly BoardEditionCard[] = [
  {
    id: 'classic-metro',
    name: 'Global World',
    tagline: '22 iconic capitals • Classic international trade routes',
    accent: '#FF6B5B',
    trim: '#38BDF8',
    highlights: ['TOKYO', 'LONDON', 'PARIS', 'NEW YORK'],
  },
  {
    id: 'corporate-empire',
    name: 'Corporate Empire',
    tagline: '22 global titans • Tech, energy, auto & finance monopolies',
    accent: '#38BDF8',
    trim: '#A78BFA',
    highlights: ['TECH HQ', 'ENERGY', 'TELECOM', 'FINANCE'],
  },
  {
    id: 'luxury-empire',
    name: 'Wealth & Luxury',
    tagline: '22 prestige estates • Private islands, yachts & grand hotels',
    accent: '#E2B45C',
    trim: '#34D399',
    highlights: ['ISLANDS', 'RESORTS', 'ALPINE', 'CRUISES'],
  },
];

const MENU_BANNER_ID = 'cg-menu-responsive-banner';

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

function IconBot({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="16" height="12" x="4" y="8" rx="3" />
      <path d="M12 8V4" />
      <circle cx="12" cy="3" r="1" />
      <path d="M9 14h.01" />
      <path d="M15 14h.01" />
    </svg>
  );
}

function IconGlobe({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M12 3a13.5 13.5 0 0 0 0 18" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18" />
    </svg>
  );
}

function IconUsers({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconInfo({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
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

/** Lightweight pure-CSS 3D tabletop board centerpiece for the Studio Menu */
function Tabletop3DPreview({ edition }: { edition: BoardEditionCard }) {
  return (
    <div className="st-board-stage" aria-hidden="true">
      <div className="st-board-ambient" style={{ background: `radial-gradient(circle, ${edition.accent}28 0%, transparent 68%)` }} />
      <div className="st-board-3d-slab">
        <div className="st-mini-grid">
          {/* Top edge strip */}
          <div className="st-mini-edge st-mini-top">
            <span className="st-mini-corner">START</span>
            <span className="st-mini-tile" style={{ '--tile-accent': '#E07A5F' } as React.CSSProperties} />
            <span className="st-mini-tile" style={{ '--tile-accent': '#E07A5F' } as React.CSSProperties} />
            <span className="st-mini-tile" style={{ '--tile-accent': '#38BDF8' } as React.CSSProperties} />
            <span className="st-mini-tile" style={{ '--tile-accent': '#38BDF8' } as React.CSSProperties} />
            <span className="st-mini-corner">JAIL</span>
          </div>

          {/* Middle row: left rail, recessed velvet arena, right rail */}
          <div className="st-mini-middle">
            <div className="st-mini-rail">
              <span className="st-mini-tile-v" style={{ '--tile-accent': '#60A5FA' } as React.CSSProperties} />
              <span className="st-mini-tile-v" style={{ '--tile-accent': '#34D399' } as React.CSSProperties} />
              <span className="st-mini-tile-v" style={{ '--tile-accent': '#34D399' } as React.CSSProperties} />
            </div>

            <div className="st-mini-center">
              <span className="st-mini-edition-tag" style={{ color: edition.accent }}>
                {edition.name}
              </span>
              <div className="st-mini-dice-row">
                <span className="st-mini-die">
                  <i /><i /><i /><i /><i />
                </span>
                <span className="st-mini-die st-mini-die-2">
                  <i /><i /><i /><i /><i /><i />
                </span>
              </div>
              <div className="st-mini-highlights">
                {edition.highlights.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              {/* Sculpted 3D Pawn Silhouettes */}
              <span className="st-mini-pawn st-pawn-1" style={{ background: edition.accent }} />
              <span className="st-mini-pawn st-pawn-2" style={{ background: edition.trim }} />
            </div>

            <div className="st-mini-rail">
              <span className="st-mini-tile-v" style={{ '--tile-accent': '#F472B6' } as React.CSSProperties} />
              <span className="st-mini-tile-v" style={{ '--tile-accent': '#FB923C' } as React.CSSProperties} />
              <span className="st-mini-tile-v" style={{ '--tile-accent': '#FB923C' } as React.CSSProperties} />
            </div>
          </div>

          {/* Bottom edge strip */}
          <div className="st-mini-edge st-mini-bottom">
            <span className="st-mini-corner">POL</span>
            <span className="st-mini-tile" style={{ '--tile-accent': '#FACC15' } as React.CSSProperties} />
            <span className="st-mini-tile" style={{ '--tile-accent': '#FACC15' } as React.CSSProperties} />
            <span className="st-mini-tile" style={{ '--tile-accent': '#F43F5E' } as React.CSSProperties} />
            <span className="st-mini-tile" style={{ '--tile-accent': '#F43F5E' } as React.CSSProperties} />
            <span className="st-mini-corner">VAC</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomeScreen({
  initialJoinCode = '',
  isInstantMultiplayer = false,
  sdkReady = false,
  graphics,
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
    initialJoinCode || isInstantMultiplayer ? 'friends' : 'bots',
  );
  const [nickname, setNickname] = useState<string>(() => {
    const saved = loadNickname().trim();
    return saved.length >= NICKNAME_MIN_LENGTH ? saved : generateGuestNickname();
  });
  const [roomCode, setRoomCode] = useState<string>(initialJoinCode.toUpperCase());

  const [selectedMapId, setSelectedMapId] = useState<MapId>('classic-metro');
  const [botCount, setBotCount] = useState<number>(3);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('MEDIUM');
  const [matchSpeed, setMatchSpeed] = useState<GameSpeed>('FAST');
  const [matchTargetPlayers, setMatchTargetPlayers] = useState<number>(4);
  const [bannerVisible, setBannerVisible] = useState<boolean>(false);

  const autoTriggeredRef = useRef(false);

  // Sync CrazyGames display name if guest has not set a custom nickname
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

  // Switch to Friends tab automatically when launched from a room invite link
  useEffect(() => {
    if (initialJoinCode) {
      setRoomCode(initialJoinCode.toUpperCase());
      setMode('friends');
    }
  }, [initialJoinCode]);

  // Support CrazyGames Instant Multiplayer direct private-room creation
  useEffect(() => {
    if (
      isInstantMultiplayer &&
      !initialJoinCode &&
      isConnected &&
      !isBusy &&
      !autoTriggeredRef.current
    ) {
      autoTriggeredRef.current = true;
      const safeName =
        nickname.trim().length >= NICKNAME_MIN_LENGTH ? nickname.trim() : generateGuestNickname();
      void onCreateRoom(safeName);
    }
  }, [isInstantMultiplayer, initialJoinCode, isConnected, isBusy, nickname, onCreateRoom]);

  // Request official CrazyGames responsive banner in reserved non-gameplay menu safe zone
  useEffect(() => {
    if (!sdkReady) return;
    let active = true;
    void cgRequestResponsiveBanner(MENU_BANNER_ID).then((loaded) => {
      if (active) setBannerVisible(loaded);
    });
    return () => {
      active = false;
      cgClearBanner(MENU_BANNER_ID);
    };
  }, [sdkReady]);

  const trimmedNickname = nickname.trim();
  const validNickname =
    trimmedNickname.length >= NICKNAME_MIN_LENGTH &&
    trimmedNickname.length <= NICKNAME_MAX_LENGTH;
  const validCode = roomCode.trim().length === ROOM_CODE_LENGTH;
  const isSearching = matchmakingStatus?.status === 'SEARCHING';

  const activeEdition =
    BOARD_EDITIONS.find((b) => b.id === selectedMapId) ?? BOARD_EDITIONS[0]!;

  const handleStartBots = async () => {
    if (!validNickname || isBusy || !isConnected) return;
    const bots = Array.from({ length: botCount }).map(() => ({ difficulty: botDifficulty }));
    await onCreateRoom(trimmedNickname, { bots });
  };

  const handleStartOnline = async () => {
    if (!validNickname || isBusy || !isConnected || isSearching) return;
    await onStartQuickMatch({
      nickname: trimmedNickname,
      mapId: selectedMapId,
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

  const qualityLabel =
    graphics.quality === 'high' ? '3D High' : graphics.quality === 'medium' ? '3D Med' : '3D Low';

  return (
    <div className={`st-menu-root st-theme-${themeMode}`}>
      <div className="st-backdrop-glow" aria-hidden="true" />

      {/* REFINED STUDIO HEADER */}
      <header className="st-header" role="banner">
        <div className="st-header-left">
          <CapitalLoopLogo variant="compact" size={26} />
          <span className={`st-live-pill ${isConnected ? 'is-online' : ''}`}>
            <span className="st-live-dot" aria-hidden="true" />
            {isConnected ? 'Server Ready' : 'Connecting…'}
          </span>
        </div>

        <div className="st-header-right">
          <button
            type="button"
            className="st-quality-pill"
            onClick={graphics.cycleQuality}
            title={`Graphics Quality: ${graphics.quality.toUpperCase()} (click to switch Low / Medium / High)`}
            aria-label={`Graphics quality ${graphics.quality}. Click to cycle.`}
          >
            <span>{qualityLabel}</span>
          </button>

          <button
            type="button"
            className="st-icon-btn"
            onClick={() => onOpenInfo('rules')}
            title="How to Play & Rules"
            aria-label="How to Play and Rules"
          >
            <IconInfo />
          </button>
          <button
            type="button"
            className="st-icon-btn"
            onClick={onOpenTheme}
            title="Board & Theme Customizer"
            aria-label="Board and Theme Customizer"
          >
            <IconPalette />
          </button>
          <button
            type="button"
            className="st-icon-btn"
            onClick={onToggleTheme}
            title={themeMode === 'dark' ? 'Switch to Daylight Ivory' : 'Switch to Obsidian Navy'}
            aria-label="Toggle Dark or Light Mode"
          >
            <IconSunMoon isLight={themeMode === 'light'} />
          </button>
          <AudioControlPopover compact />
        </div>
      </header>

      {/* MAIN STUDIO STAGE — ZERO DUPLICATE CONTROLS */}
      <main className="st-stage">
        {/* LEFT: SINGLE UNIFIED COMMAND CONSOLE */}
        <section className="st-command-card" aria-label="Play CapitalLoop">
          <div className="st-brand-copy">
            <span className="st-kicker">3D Tabletop Property Strategy</span>
            <h1 className="st-headline">
              Build your empire.
              <span> Own the table.</span>
            </h1>
          </div>

          {savedReconnectCreds && (
            <button
              type="button"
              className="st-reconnect-bar"
              disabled={isBusy || !isConnected}
              onClick={() => void onReconnect(savedReconnectCreds)}
            >
              <span>Resume active match · Room {savedReconnectCreds.roomCode}</span>
              <strong>Rejoin →</strong>
            </button>
          )}

          {/* Guest Nickname */}
          <div className="st-field">
            <label className="st-label" htmlFor="st-nickname">
              Player Name
            </label>
            <input
              id="st-nickname"
              type="text"
              className="st-input"
              placeholder="Enter nickname (2–18 chars)"
              maxLength={NICKNAME_MAX_LENGTH}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          {/* Clean Segmented Mode Switcher (No Duplicate Hero Buttons) */}
          <div className="st-mode-tabs" role="tablist" aria-label="Game modes">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'bots'}
              className={`st-mode-tab ${mode === 'bots' ? 'is-active' : ''}`}
              onClick={() => setMode('bots')}
            >
              <IconBot />
              <span>Solo vs Bots</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'online'}
              className={`st-mode-tab ${mode === 'online' ? 'is-active' : ''}`}
              onClick={() => setMode('online')}
            >
              <IconGlobe />
              <span>Play Online</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'friends'}
              className={`st-mode-tab ${mode === 'friends' ? 'is-active' : ''}`}
              onClick={() => setMode('friends')}
            >
              <IconUsers />
              <span>With Friends</span>
            </button>
          </div>

          {/* MODE 1: SOLO VS AI BOTS */}
          {mode === 'bots' && (
            <div className="st-mode-body">
              <div className="st-row-2">
                <div className="st-field">
                  <label className="st-label" htmlFor="st-bot-count">
                    Opponents
                  </label>
                  <select
                    id="st-bot-count"
                    className="st-select"
                    value={botCount}
                    onChange={(e) => setBotCount(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} AI Rival{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="st-field">
                  <label className="st-label" htmlFor="st-bot-diff">
                    AI Skill
                  </label>
                  <select
                    id="st-bot-diff"
                    className="st-select"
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
                className="st-cta-primary"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handleStartBots()}
              >
                <IconPlay size={16} />
                <span>{isBusy ? 'Preparing Table…' : `Play vs ${botCount} AI Bots`}</span>
              </button>
            </div>
          )}

          {/* MODE 2: PLAY ONLINE */}
          {mode === 'online' && (
            <div className="st-mode-body">
              {!publicConfig.matchmakingEnabled ? (
                <div className="st-status-card">
                  <p>Online queue is currently paused. Start a Bot Match or Private Room instead.</p>
                </div>
              ) : isSearching && matchmakingStatus ? (
                <div className="st-status-card">
                  <div className="st-spinner" aria-hidden="true" />
                  <strong>Matching Players…</strong>
                  <p>
                    {matchmakingStatus.queueSize} / {matchmakingStatus.targetPlayers} ready · Smart AI fills open seats automatically
                  </p>
                  <button
                    type="button"
                    className="st-cta-secondary"
                    onClick={() => void onCancelQuickMatch()}
                  >
                    Cancel Queue
                  </button>
                </div>
              ) : (
                <>
                  <div className="st-row-2">
                    <div className="st-field">
                      <label className="st-label" htmlFor="st-mm-players">
                        Table Size
                      </label>
                      <select
                        id="st-mm-players"
                        className="st-select"
                        value={matchTargetPlayers}
                        onChange={(e) => setMatchTargetPlayers(Number(e.target.value))}
                      >
                        <option value={2}>2 Players</option>
                        <option value={3}>3 Players</option>
                        <option value={4}>4 Players</option>
                      </select>
                    </div>

                    <div className="st-field">
                      <label className="st-label" htmlFor="st-mm-speed">
                        Match Pace
                      </label>
                      <select
                        id="st-mm-speed"
                        className="st-select"
                        value={matchSpeed}
                        onChange={(e) => setMatchSpeed(e.target.value as GameSpeed)}
                      >
                        <option value="FAST">Fast (8–12 min)</option>
                        <option value="NORMAL">Classic Pace</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="st-cta-primary"
                    disabled={!validNickname || isBusy || !isConnected}
                    onClick={() => void handleStartOnline()}
                  >
                    <IconGlobe size={16} />
                    <span>Find Online Match · {activeEdition.name}</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* MODE 3: PRIVATE ROOM WITH FRIENDS */}
          {mode === 'friends' && (
            <div className="st-mode-body">
              <button
                type="button"
                className="st-cta-primary"
                disabled={!validNickname || isBusy || !isConnected}
                onClick={() => void handleCreatePrivate()}
              >
                <IconUsers size={16} />
                <span>Create Private Room</span>
              </button>

              <div className="st-or-line">or join by 5-letter room code</div>

              <form className="st-join-row" onSubmit={(e) => void handleJoinPrivate(e)}>
                <input
                  type="text"
                  className="st-input st-code-field"
                  placeholder="A B 1 2 C"
                  maxLength={ROOM_CODE_LENGTH}
                  value={roomCode}
                  onChange={(e) =>
                    setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  aria-label="5-character room code"
                />
                <button
                  type="submit"
                  className="st-cta-secondary"
                  disabled={!validNickname || !validCode || isBusy || !isConnected}
                >
                  Join Room
                </button>
              </form>
            </div>
          )}
        </section>

        {/* RIGHT: 3D TABLETOP SHOWCASE & EDITION SELECTOR */}
        <section className="st-showcase-card" aria-label="3D Board Editions">
          <Tabletop3DPreview edition={activeEdition} />

          <div className="st-edition-strip" role="radiogroup" aria-label="Select board edition">
            {BOARD_EDITIONS.map((edition) => {
              const selected = edition.id === selectedMapId;
              return (
                <button
                  key={edition.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`st-edition-btn ${selected ? 'is-selected' : ''}`}
                  style={{ '--ed-accent': edition.accent } as React.CSSProperties}
                  onClick={() => setSelectedMapId(edition.id)}
                >
                  <span className="st-edition-dot" />
                  <span className="st-edition-text">
                    <strong>{edition.name}</strong>
                    <small>{edition.tagline}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* OFFICIAL CRAZYGAMES RESPONSIVE BANNER AD SAFE ZONE (Non-Gameplay Menu Only) */}
      <div
        className={`st-ad-safe-zone ${bannerVisible ? 'is-active' : ''}`}
        aria-label="Advertisement area"
      >
        <div id={MENU_BANNER_ID} className="st-ad-banner-slot" />
      </div>
    </div>
  );
}
