import type { ColorGroup } from '@capitalloop/shared';
import { useState } from 'react';
import { cgRequestAd, isCrazyGamesReady } from '../services/crazyGamesSdk';
import { soundService } from '../services/soundService';
import {
  VIP_THEME_PRESETS,
  type ThemeConfig,
  type ThemeMode,
  type VipThemePreset,
  type VipThemePresetId,
} from '../types/theme';

interface ThemeCustomizerProps {
  theme: ThemeConfig;
  onSetMode: (mode: ThemeMode) => void;
  onApplyPreset?: (preset: ThemeConfig) => void;
  onUpdateField: (
    field: 'mainBg' | 'surfaceBg' | 'boardBg' | 'accentColor' | 'buttonColor',
    value: string,
  ) => void;
  onUpdateGroupColor: (group: ColorGroup, value: string) => void;
  onReset: () => void;
}

const UNLOCKED_VIP_STORAGE_KEY = 'capitalloop_cg_unlocked_vip_themes_v1';

const GROUP_LABELS: { key: ColorGroup; label: string }[] = [
  { key: 'brown', label: 'Tier 1 (Brazil / Retail / Vineyards)' },
  { key: 'lightBlue', label: 'Tier 2 (Italy / Industry / Shopping)' },
  { key: 'pink', label: 'Tier 3 (Germany / Telecom / Alpine)' },
  { key: 'orange', label: 'Tier 4 (India / Media / Stadiums)' },
  { key: 'red', label: 'Tier 5 (Japan / Auto / Hotels)' },
  { key: 'yellow', label: 'Tier 6 (France / Energy / Cruises)' },
  { key: 'green', label: 'Tier 7 (UK / Finance / Resorts)' },
  { key: 'darkBlue', label: 'Tier 8 (USA / Big Tech / Islands)' },
];

function loadUnlockedVipThemes(): Set<VipThemePresetId> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(UNLOCKED_VIP_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const validIds = new Set<string>(VIP_THEME_PRESETS.map((p) => p.id));
    return new Set(
      parsed.filter((id): id is VipThemePresetId => typeof id === 'string' && validIds.has(id)),
    );
  } catch {
    return new Set();
  }
}

function saveUnlockedVipThemes(ids: Set<VipThemePresetId>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UNLOCKED_VIP_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage quota / private-browsing errors
  }
}

function VideoAdIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="14" x="3" y="5" rx="2.5" />
      <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ThemeCustomizer({
  theme,
  onSetMode,
  onApplyPreset,
  onUpdateField,
  onUpdateGroupColor,
  onReset,
}: ThemeCustomizerProps) {
  const [unlockedIds, setUnlockedIds] = useState<Set<VipThemePresetId>>(loadUnlockedVipThemes);
  const [pendingPreset, setPendingPreset] = useState<VipThemePreset | null>(null);
  const [adLoading, setAdLoading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const applyVipConfig = (preset: VipThemePreset) => {
    if (onApplyPreset) {
      onApplyPreset(preset.config);
      return;
    }
    onSetMode(preset.config.mode);
    onUpdateField('mainBg', preset.config.mainBg);
    onUpdateField('surfaceBg', preset.config.surfaceBg);
    onUpdateField('boardBg', preset.config.boardBg);
    onUpdateField('accentColor', preset.config.accentColor);
    onUpdateField('buttonColor', preset.config.buttonColor);
    for (const [group, hex] of Object.entries(preset.config.groupColors)) {
      onUpdateGroupColor(group as ColorGroup, hex);
    }
  };

  const handleVipCardClick = (preset: VipThemePreset) => {
    if (adLoading) return;
    setFeedback(null);

    if (unlockedIds.has(preset.id)) {
      setPendingPreset(null);
      applyVipConfig(preset);
      setFeedback({ kind: 'ok', text: `${preset.name} theme applied!` });
      return;
    }

    setPendingPreset(preset);
  };

  const handleWatchRewardedAd = async () => {
    if (!pendingPreset || adLoading) return;
    const target = pendingPreset;
    setAdLoading(true);
    setFeedback(null);

    try {
      const completed = await cgRequestAd('rewarded', {
        onStart: () => {
          soundService.setAdMuted(true);
        },
        onFinish: () => {
          soundService.setAdMuted(false);
        },
        onError: () => {
          soundService.setAdMuted(false);
        },
      });

      soundService.setAdMuted(false);

      if (completed) {
        const nextUnlocked = new Set(unlockedIds);
        nextUnlocked.add(target.id);
        setUnlockedIds(nextUnlocked);
        saveUnlockedVipThemes(nextUnlocked);
        applyVipConfig(target);
        soundService.play('setComplete');
        setPendingPreset(null);
        setFeedback({
          kind: 'ok',
          text: `${target.name} permanently unlocked and applied!`,
        });
      } else {
        setFeedback({
          kind: 'warn',
          text: isCrazyGamesReady()
            ? 'Ad could not complete right now. Please try again in a moment (disable adblock if enabled).'
            : 'Rewarded ads run inside the CrazyGames portal / QA tool. Standard themes & color pickers are free below!',
        });
      }
    } finally {
      soundService.setAdMuted(false);
      setAdLoading(false);
    }
  };

  const isDefaultDark = theme.mode === 'dark' && (!theme.presetId || theme.presetId === 'default-dark');
  const isDefaultLight = theme.mode === 'light' && (!theme.presetId || theme.presetId === 'default-light');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Standard Free Presets */}
      <div>
        <div className="setting-label" style={{ marginBottom: 8 }}>
          Free Standard Themes
        </div>
        <div className="theme-preset-grid">
          <button
            type="button"
            className={`theme-preset-card ${isDefaultDark ? 'selected' : ''}`}
            disabled={adLoading}
            onClick={() => {
              setPendingPreset(null);
              setFeedback(null);
              onSetMode('dark');
            }}
          >
            <span className="theme-swatch-preview theme-swatch-dark" aria-hidden="true">
              <span />
              <span />
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>Midnight Arcade</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Deep midnight-purple, neon-violet &amp; crisp dark glass
              </div>
            </div>
          </button>

          <button
            type="button"
            className={`theme-preset-card ${isDefaultLight ? 'selected' : ''}`}
            disabled={adLoading}
            onClick={() => {
              setPendingPreset(null);
              setFeedback(null);
              onSetMode('light');
            }}
          >
            <span className="theme-swatch-preview theme-swatch-light" aria-hidden="true">
              <span />
              <span />
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>Daylight Ivory</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Clean white board surface &amp; high-contrast ink
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Optional Cosmetic VIP Themes (Rewarded Ad Unlock — 100% Optional) */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 8,
            flexWrap: 'wrap',
          }}
        >
          <span className="setting-label">VIP Cosmetic Themes (Optional)</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            Watch 1 short ad to unlock permanently
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 8,
          }}
        >
          {VIP_THEME_PRESETS.map((preset) => {
            const isUnlocked = unlockedIds.has(preset.id);
            const isActive = theme.presetId === preset.id;
            const isPending = pendingPreset?.id === preset.id;

            return (
              <button
                key={preset.id}
                type="button"
                className={`theme-preset-card ${isActive ? 'selected' : ''}`}
                disabled={adLoading}
                onClick={() => handleVipCardClick(preset)}
                style={{
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: 10,
                  borderColor: isPending
                    ? preset.swatches[1]
                    : isActive
                      ? preset.swatches[1]
                      : undefined,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {preset.swatches.map((hex) => (
                      <span
                        key={hex}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: hex,
                          border: '1px solid rgba(255,255,255,0.35)',
                          display: 'inline-block',
                        }}
                      />
                    ))}
                  </span>

                  {isUnlocked ? (
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: isActive
                          ? 'rgba(16, 185, 129, 0.22)'
                          : 'rgba(148, 163, 184, 0.16)',
                        color: isActive ? '#34d399' : 'var(--text-secondary)',
                      }}
                    >
                      {isActive ? 'Active' : 'Unlocked'}
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'rgba(245, 158, 11, 0.18)',
                        color: '#fbbf24',
                      }}
                    >
                      <VideoAdIcon size={11} />
                      <span>Watch Ad</span>
                    </span>
                  )}
                </div>

                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>{preset.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                    {preset.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Explicit CrazyGames-Compliant Rewarded Ad Confirmation (Equal-Sized Confirm & Cancel) */}
        {pendingPreset && !unlockedIds.has(pendingPreset.id) && (
          <div
            role="region"
            aria-label="Unlock VIP theme with rewarded ad"
            style={{
              marginTop: 10,
              padding: 12,
              borderRadius: 12,
              background: 'var(--bg-surface-solid, #151934)',
              border: `1px solid ${pendingPreset.swatches[1]}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.8rem', lineHeight: 1.35 }}>
              <strong>Unlock {pendingPreset.name} Theme?</strong> Watch 1 short optional video ad to
              unlock this cosmetic theme permanently for this browser.
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
              }}
            >
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={adLoading}
                onClick={() => {
                  setPendingPreset(null);
                  setFeedback(null);
                }}
              >
                Not Now
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={adLoading}
                onClick={() => void handleWatchRewardedAd()}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <VideoAdIcon size={14} />
                <span>{adLoading ? 'Loading Ad...' : 'Watch Ad'}</span>
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            style={{
              marginTop: 8,
              padding: '7px 10px',
              borderRadius: 9,
              fontSize: '0.75rem',
              fontWeight: 600,
              background:
                feedback.kind === 'ok' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
              border:
                feedback.kind === 'ok'
                  ? '1px solid rgba(52, 211, 153, 0.35)'
                  : '1px solid rgba(251, 191, 36, 0.35)',
              color: feedback.kind === 'ok' ? '#34d399' : '#fbbf24',
            }}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Free Manual Color Pickers */}
      <div>
        <div className="setting-label" style={{ marginBottom: 8 }}>
          Interface &amp; Board Colors
        </div>
        <div className="settings-grid">
          <ColorPickerRow
            label="Main Background"
            value={theme.mainBg}
            onChange={(v) => onUpdateField('mainBg', v)}
          />
          <ColorPickerRow
            label="Panel Surface"
            value={theme.surfaceBg}
            onChange={(v) => onUpdateField('surfaceBg', v)}
          />
          <ColorPickerRow
            label="Board Background"
            value={theme.boardBg}
            onChange={(v) => onUpdateField('boardBg', v)}
          />
          <ColorPickerRow
            label="Accent Color"
            value={theme.accentColor}
            onChange={(v) => onUpdateField('accentColor', v)}
          />
          <ColorPickerRow
            label="Primary Buttons"
            value={theme.buttonColor}
            onChange={(v) => onUpdateField('buttonColor', v)}
          />
        </div>
      </div>

      <div>
        <div className="setting-label" style={{ marginBottom: 8 }}>
          Property Set Accent Colors (Deed &amp; Trade Badges)
        </div>
        <div className="settings-grid">
          {GROUP_LABELS.map((group) => (
            <ColorPickerRow
              key={group.key}
              label={group.label}
              value={theme.groupColors[group.key]}
              onChange={(v) => onUpdateGroupColor(group.key, v)}
            />
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={adLoading}
          onClick={() => {
            setPendingPreset(null);
            setFeedback(null);
            onReset();
          }}
        >
          Reset to Default Preset
        </button>
      </div>
    </div>
  );
}

function ColorPickerRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <label className="setting-item setting-item-toggle" style={{ cursor: 'pointer' }}>
      <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{label}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: 34,
          height: 26,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          padding: 0,
          flexShrink: 0,
        }}
      />
    </label>
  );
}
