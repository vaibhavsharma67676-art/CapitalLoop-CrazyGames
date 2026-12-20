import type { CSSProperties } from 'react';
import '../styles/studio-tokens-chat.css';

function isLightHexColor(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.64;
}

/**
 * Pure vector CapitalLoop "C" emblem (Strategy Loop Arc + Arrowhead + Twin Bars).
 * Zero gradient IDs or filters — renders razor-sharp at 60 FPS on mobile & desktop.
 */
export function CapitalLoopTokenMark({
  size = 18,
  inkColor = '#FFFFFF',
  etchedShadow = true,
  className = '',
}: {
  size?: number;
  inkColor?: string;
  etchedShadow?: boolean;
  className?: string;
}) {
  const shadowColor =
    inkColor === '#FFFFFF' ? 'rgba(9, 13, 22, 0.42)' : 'rgba(255, 255, 255, 0.5)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`cl-token-mark-svg ${className}`.trim()}
      aria-hidden="true"
    >
      {etchedShadow && (
        <g transform="translate(0 1.6)">
          <path
            d="M44.5 19.5A17.8 17.8 0 1 0 47.4 40.8"
            stroke={shadowColor}
            strokeWidth="6.2"
            strokeLinecap="round"
          />
          <path
            d="M41.5 14.2L49.4 17.4L45.2 24.8"
            stroke={shadowColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="23.5" y="31" width="5.4" height="12.5" rx="1.6" fill={shadowColor} />
          <rect x="31.5" y="24" width="5.4" height="19.5" rx="1.6" fill={shadowColor} />
          <rect x="39.5" y="28.5" width="4.2" height="15" rx="1.5" fill={shadowColor} />
        </g>
      )}

      <path
        d="M44.5 19.5A17.8 17.8 0 1 0 47.4 40.8"
        stroke={inkColor}
        strokeWidth="5.4"
        strokeLinecap="round"
      />
      <path
        d="M41.5 14.2L49.4 17.4L45.2 24.8"
        stroke={inkColor}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="23.5" y="31" width="5.4" height="12.5" rx="1.6" fill={inkColor} />
      <rect x="31.5" y="24" width="5.4" height="19.5" rx="1.6" fill={inkColor} />
      <rect x="39.5" y="28.5" width="4.2" height="15" rx="1.5" fill={inkColor} fillOpacity="0.86" />
    </svg>
  );
}

interface TokenEmojiGlyphProps {
  emoji?: string;
  color?: string;
  size?: number;
  className?: string;
}

/**
 * Backward-compatible token mark renderer used in PlayerListPanel, MobileCashStrip & TradeModal.
 */
export function TokenEmojiGlyph({
  color,
  size = 18,
  className = '',
}: TokenEmojiGlyphProps) {
  const inkColor = isLightHexColor(color) ? '#0F172A' : '#FFFFFF';
  return (
    <CapitalLoopTokenMark
      size={Math.max(12, Math.round(size * 1.05))}
      inkColor={inkColor}
      etchedShadow
      className={className}
    />
  );
}

interface EmojiPlayerTokenProps {
  emoji?: string;
  color: string;
  size?: number;
  isCurrent?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Sculpted 3D Round Tabletop Coin Token — fully filled with the player's chosen color,
 * top-left specular dome lighting, milled inner bevel & centered CapitalLoop "C" emblem.
 */
export function EmojiPlayerToken({
  color,
  size = 28,
  isCurrent = false,
  compact = false,
  className = '',
}: EmojiPlayerTokenProps) {
  const isLight = isLightHexColor(color);
  const inkColor = isLight ? '#0F172A' : '#FFFFFF';
  const markSize = Math.max(11, Math.round(size * 0.72));

  return (
    <div
      className={[
        'emoji-player-token',
        'cl-token-coin',
        isLight ? 'is-light-color' : '',
        isCurrent ? 'active-mover' : '',
        compact ? 'compact-token' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          width: size,
          height: size,
          '--token-color': color,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span className="cl-token-bevel" aria-hidden="true" />
      <CapitalLoopTokenMark size={markSize} inkColor={inkColor} etchedShadow />
    </div>
  );
}

