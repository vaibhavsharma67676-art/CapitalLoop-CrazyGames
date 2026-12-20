import {
  getTeamPreset,
  TEAM_COLOR_PRESETS,
  type ClientGameState,
} from '@capitalloop/shared';
import { useState } from 'react';
import { CrownIcon } from '../assets/icons';
import { cgRequestAd } from '../services/crazyGamesSdk';
import { soundService } from '../services/soundService';
import { ModalShell } from './ModalShell';

interface GameOverModalProps {
  gameState: ClientGameState;
  isHost: boolean;
  onReturnToLobby: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

function resolveTeamInfo(gameState: ClientGameState, teamId: string | null | undefined) {
  if (!teamId) return null;
  const fromState = gameState.teams?.find((t) => t.id === teamId);
  if (fromState) return { id: fromState.id, name: fromState.name, color: fromState.color };
  const fromPreset = TEAM_COLOR_PRESETS.find((t) => t.id === teamId);
  if (fromPreset) return { id: fromPreset.id, name: fromPreset.name, color: fromPreset.color };
  const fallback = getTeamPreset(teamId);
  return { id: fallback.id, name: fallback.name, color: fallback.color };
}

export function GameOverModal({
  gameState,
  isHost,
  onReturnToLobby,
  onLeaveRoom,
}: GameOverModalProps) {
  const [transitioning, setTransitioning] = useState<'rematch' | 'leave' | null>(null);

  const winner = gameState.winnerId ? gameState.players[gameState.winnerId] : undefined;
  const isTeamVictory =
    gameState.settings.gameMode === 'TEAM' && Boolean(gameState.winnerTeamId);
  const winningTeam = isTeamVictory
    ? resolveTeamInfo(gameState, gameState.winnerTeamId)
    : null;

  const winningTeamMembers = isTeamVictory
    ? Object.values(gameState.players).filter((p) => p.teamId === gameState.winnerTeamId)
    : [];

  const runWithMidgameAd = async (
    kind: 'rematch' | 'leave',
    action: () => Promise<void>,
  ) => {
    if (transitioning) return;
    setTransitioning(kind);
    try {
      await cgRequestAd('midgame', {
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
      await action();
    } finally {
      soundService.setAdMuted(false);
      setTransitioning(null);
    }
  };

  return (
    <ModalShell
      title={isTeamVictory ? 'Team Victory!' : 'Match Complete'}
      subtitle={`Finished in ${gameState.turnNumber} turns`}
      dismissible={false}
    >
      <div
        style={{
          padding: 18,
          borderRadius: 14,
          background:
            isTeamVictory && winningTeam
              ? `linear-gradient(135deg, ${winningTeam.color}30, rgba(16, 185, 129, 0.16))`
              : 'linear-gradient(135deg, rgba(139, 92, 246, 0.28), rgba(6, 182, 212, 0.18))',
          border: `1.5px solid ${winningTeam?.color ?? 'rgba(167, 139, 250, 0.45)'}`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <span className="game-over-winner" style={{ display: 'inline-flex' }}>
          <CrownIcon size={34} style={{ color: '#fbbf24' }} />
        </span>
        <div
          style={{
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontWeight: 700,
          }}
        >
          {isTeamVictory ? 'Winning Team' : 'Champion'}
        </div>
        <div
          style={{
            fontSize: '1.5rem',
            fontWeight: 800,
            color: winningTeam?.color ?? winner?.color ?? 'var(--text-primary)',
          }}
        >
          {isTeamVictory ? (winningTeam?.name ?? 'Champion Team') : (winner?.nickname ?? 'Champion')}
        </div>

        {isTeamVictory && winningTeamMembers.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 6,
              marginTop: 4,
            }}
          >
            {winningTeamMembers.map((member) => (
              <span
                key={member.id}
                className="badge-pill"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  borderColor: winningTeam?.color,
                }}
              >
                <span>{member.tokenEmoji}</span>
                <span>{member.nickname}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <table className="deed-rent-table">
        <thead>
          <tr style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
            <th style={{ textAlign: 'left', padding: 6 }}>#</th>
            <th style={{ textAlign: 'left', padding: 6 }}>Player</th>
            <th style={{ textAlign: 'right', padding: 6 }}>Properties</th>
            <th style={{ textAlign: 'right', padding: 6 }}>Net Worth</th>
          </tr>
        </thead>
        <tbody>
          {gameState.rankings.map((row) => {
            const teamMeta =
              gameState.settings.gameMode === 'TEAM'
                ? resolveTeamInfo(gameState, row.teamId ?? gameState.players[row.playerId]?.teamId)
                : null;
            const onWinningTeam =
              isTeamVictory &&
              (row.teamId ?? gameState.players[row.playerId]?.teamId) === gameState.winnerTeamId;

            return (
              <tr key={row.playerId}>
                <td style={{ fontWeight: onWinningTeam ? 800 : 600 }}>#{row.rank}</td>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="color-dot" style={{ background: row.color }} />
                    <strong>{row.nickname}</strong>
                    {teamMeta && (
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          color: teamMeta.color,
                        }}
                      >
                        • {teamMeta.name}
                      </span>
                    )}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>{row.propertiesOwned}</td>
                <td
                  style={{
                    textAlign: 'right',
                    color: row.isBankrupt ? '#fb7185' : '#10b981',
                    fontWeight: 700,
                  }}
                >
                  {row.isBankrupt
                    ? onWinningTeam
                      ? 'Team Win'
                      : 'Bankrupt'
                    : `$${row.netWorth.toLocaleString()}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={transitioning !== null}
          onClick={() => void runWithMidgameAd('leave', onLeaveRoom)}
        >
          {transitioning === 'leave' ? 'Leaving...' : 'Leave Room'}
        </button>

        {isHost ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={transitioning !== null}
            onClick={() => void runWithMidgameAd('rematch', onReturnToLobby)}
          >
            {transitioning === 'rematch' ? 'Loading Lobby...' : 'Play Again (Same Room)'}
          </button>
        ) : (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Waiting for host to start a rematch in this room...
          </span>
        )}
      </div>
    </ModalShell>
  );
}
