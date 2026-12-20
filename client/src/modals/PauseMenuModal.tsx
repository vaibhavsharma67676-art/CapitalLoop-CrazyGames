import type { PrivateRoomSnapshot } from '@capitalloop/shared';
import { useEffect, useState } from 'react';
import { SettingsPanel } from '../components/SettingsPanel';
import type {
  GraphicsQuality,
  GraphicsQualityController,
} from '../hooks/useGraphicsQuality';
import type { InfoModalTab } from './AboutLegalModal';
import { ModalShell } from './ModalShell';
import { soundService, type AudioStateSnapshot } from '../services/soundService';
import '../styles/studio-tabletop-finish.css';

interface PauseMenuModalProps {
  room: PrivateRoomSnapshot;
  graphics: GraphicsQualityController;
  onClose: () => void;
  onOpenTheme: () => void;
  onOpenInfo: (tab?: InfoModalTab) => void;
  onLeaveRoom: () => Promise<void>;
}

type PauseTab = 'options' | 'rules';

const QUALITY_OPTIONS: ReadonlyArray<{
  id: GraphicsQuality;
  label: string;
  desc: string;
}> = [
  { id: 'low', label: 'Low', desc: 'Ultra-fast flat mode for low-end devices' },
  { id: 'medium', label: 'Medium', desc: 'Balanced 3D depth, hops & shadows' },
  { id: 'high', label: 'High', desc: 'Full studio lighting, bevels & beacons' },
];

export function PauseMenuModal({
  room,
  graphics,
  onClose,
  onOpenTheme,
  onOpenInfo,
  onLeaveRoom,
}: PauseMenuModalProps) {
  const [tab, setTab] = useState<PauseTab>('options');
  const [audio, setAudio] = useState<AudioStateSnapshot>(() => soundService.getState());
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setAudio(soundService.getState());
    return soundService.subscribe(setAudio);
  }, []);

  const handleConfirmLeave = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await onLeaveRoom();
    } finally {
      setLeaving(false);
    }
  };

  return (
    <ModalShell
      title="Game Menu & Options"
      subtitle={`Room ${room.roomCode} • Live match continues while menu is open`}
      wide
      onClose={onClose}
    >
      {/* Top Tabs */}
      <div className="st-pause-tabs" role="tablist" aria-label="Game menu sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'options'}
          className={`st-pause-tab ${tab === 'options' ? 'is-active' : ''}`}
          onClick={() => setTab('options')}
        >
          Graphics &amp; Audio
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rules'}
          className={`st-pause-tab ${tab === 'rules' ? 'is-active' : ''}`}
          onClick={() => setTab('rules')}
        >
          Active Room Rules
        </button>
      </div>

      {tab === 'options' ? (
        <div className="st-pause-body">
          {/* Adaptive 3D Graphics Quality */}
          <section className="st-pause-section" aria-label="Graphics quality">
            <div className="st-pause-section-head">
              <span className="setting-label">3D Graphics Quality</span>
              <label className="st-pause-auto-toggle">
                <input
                  type="checkbox"
                  checked={graphics.autoAdaptive}
                  onChange={(e) => graphics.setAutoAdaptive(e.target.checked)}
                />
                <span>Auto-Adaptive FPS</span>
              </label>
            </div>

            <div className="st-quality-grid" role="radiogroup" aria-label="Select graphics tier">
              {QUALITY_OPTIONS.map((opt) => {
                const selected = graphics.quality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`st-quality-card ${selected ? 'is-selected' : ''}`}
                    onClick={() => graphics.setQuality(opt.id)}
                  >
                    <strong>{opt.label}</strong>
                    <span>{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Audio Controls */}
          <section className="st-pause-section" aria-label="Audio controls">
            <div className="st-pause-section-head">
              <span className="setting-label">Audio &amp; Music</span>
              <button
                type="button"
                className={`btn btn-xs ${audio.muted ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => soundService.toggleMute()}
              >
                {audio.muted ? 'Unmute All' : 'Mute All'}
              </button>
            </div>

            <div className="st-audio-sliders">
              <label className="st-slider-row">
                <span className="st-slider-label">
                  <span>Sound Effects (SFX)</span>
                  <strong>{Math.round(audio.sfxVolume * 100)}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.sfxVolume * 100)}
                  onChange={(e) => soundService.setSfxVolume(Number(e.target.value) / 100)}
                />
              </label>

              <label className="st-slider-row">
                <span className="st-slider-label">
                  <span>Ambient Background Music</span>
                  <span className="st-music-meta">
                    <button
                      type="button"
                      className="st-inline-chip-btn"
                      onClick={() => soundService.toggleMusic()}
                    >
                      {audio.musicEnabled ? 'On' : 'Off'}
                    </button>
                    <strong>{Math.round(audio.musicVolume * 100)}%</strong>
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.musicVolume * 100)}
                  onChange={(e) => soundService.setMusicVolume(Number(e.target.value) / 100)}
                />
              </label>
            </div>
          </section>

          {/* Quick Shortcuts */}
          <section className="st-pause-section" aria-label="Customization and help">
            <div className="st-pause-shortcuts">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onClose();
                  onOpenTheme();
                }}
              >
                Board &amp; VIP Themes
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onClose();
                  onOpenInfo('guide');
                }}
              >
                How to Play
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onClose();
                  onOpenInfo('rules');
                }}
              >
                Full Rulebook
              </button>
            </div>
          </section>
        </div>
      ) : (
        <div className="st-pause-rules-scroll">
          <SettingsPanel
            settings={room.settings}
            editable={false}
            currentPlayerCount={room.players.length}
            compactBoards
          />
        </div>
      )}

      {/* Footer: Safe 2-Step Leave + Resume */}
      <div className="modal-actions st-pause-footer">
        {confirmLeave ? (
          <div className="st-leave-confirm-row">
            <span className="st-leave-confirm-text">Leave this match?</span>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              disabled={leaving}
              onClick={() => setConfirmLeave(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger btn-xs"
              disabled={leaving}
              onClick={() => void handleConfirmLeave()}
            >
              {leaving ? 'Leaving…' : 'Confirm Leave'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: '#fb7185' }}
            onClick={() => setConfirmLeave(true)}
          >
            Leave Match
          </button>
        )}

        <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
          Resume Match
        </button>
      </div>
    </ModalShell>
  );
}
