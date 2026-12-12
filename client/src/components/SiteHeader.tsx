import { CapitalLoopLogo } from '../assets/CapitalLoopLogo';
import { AudioControlPopover } from './AudioControlPopover';
import type { ThemeMode } from '../types/theme';

export interface HeaderUser {
  username: string;
  avatarUrl: string | null;
  level: number;
}

interface SiteHeaderProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onOpenInfo: () => void;
  onNavigateHome: () => void;
  user?: HeaderUser | null;
  onOpenProfile?: () => void;
  onOpenLogin?: () => void;
  onLogout?: () => void;
}

function HeaderInfoIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function HeaderThemeIcon({ isLight }: { isLight: boolean }) {
  return isLight ? (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  ) : (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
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

/**
 * Clean CrazyGames-ready compact header (no external links or login walls).
 */
export function SiteHeader({
  themeMode,
  onToggleTheme,
  onOpenInfo,
  onNavigateHome,
}: SiteHeaderProps) {
  return (
    <header className="site-header tw-site-header" role="banner">
      <button
        type="button"
        className="tw-brand-btn"
        onClick={onNavigateHome}
        aria-label="CapitalLoop — back to main menu"
      >
        <CapitalLoopLogo variant="compact" size={28} />
      </button>

      <div className="tw-header-actions">
        <button
          type="button"
          className="tw-icon-circle"
          title="Game Rules"
          onClick={onOpenInfo}
          aria-label="Open Game Rules"
        >
          <HeaderInfoIcon />
        </button>
        <button
          type="button"
          className="tw-icon-circle"
          title={themeMode === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          onClick={onToggleTheme}
          aria-label="Toggle light or dark theme"
        >
          <HeaderThemeIcon isLight={themeMode === 'light'} />
        </button>
        <AudioControlPopover />
      </div>
    </header>
  );
}
