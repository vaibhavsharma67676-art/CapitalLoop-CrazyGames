import {
  EXTRA_TIME_GRANT_SECONDS,
  EXTRA_TIME_MAX_PER_TURN_SECONDS,
  type ClientGameState,
  type GameAction,
} from '@capitalloop/shared';
import { memo, useState } from 'react';
import { ClockIcon } from '../assets/icons';

interface GrantExtraTimeButtonProps {
  gameState: ClientGameState;
  myPlayerId: string;
  onAction: (action: GameAction) => Promise<boolean>;
  /** Compact rendering for space-constrained mobile HUDs. */
  compact?: boolean;
}

/**
 * Request-first extra-time control (+1 minute per grant):
 * - Active player clicks "+1m?" to request extra time from other players.
 * - Non-active players only see "Give +1m" while the active player is actively requesting it.
 */
export const GrantExtraTimeButton = memo(function GrantExtraTimeButton({
  gameState,
  myPlayerId,
  onAction,
  compact = false,
}: GrantExtraTimeButtonProps) {
  const [busy, setBusy] = useState(false);

  const currentPlayerId = gameState.turnOrder[gameState.currentPlayerIndex];
  const currentPlayer = currentPlayerId ? gameState.players[currentPlayerId] : undefined;
  const me = gameState.players[myPlayerId];
  const extensions = gameState.turnTimeExtensions ?? {
    grantedBy: [],
    totalSeconds: 0,
    requested: false,
  };

  const timerActive =
    gameState.phase !== 'GAME_OVER' &&
    gameState.phase !== 'AUCTION_ACTIVE' &&
    Boolean(me) &&
    !me!.isBankrupt &&
    Boolean(currentPlayer) &&
    gameState.turnDeadlineAt !== null;

  if (!timerActive || !currentPlayer) return null;

  const isMyTurn = currentPlayerId === myPlayerId;
  const hasCapRemaining =
    extensions.totalSeconds + EXTRA_TIME_GRANT_SECONDS <= EXTRA_TIME_MAX_PER_TURN_SECONDS;
  const isRequested = Boolean(extensions.requested);
  const unitLabel =
    EXTRA_TIME_GRANT_SECONDS % 60 === 0
      ? `${EXTRA_TIME_GRANT_SECONDS / 60}m`
      : `${EXTRA_TIME_GRANT_SECONDS}s`;

  const handleRequest = async () => {
    if (busy || isRequested || !hasCapRemaining) return;
    setBusy(true);
    try {
      await onAction({ type: 'REQUEST_EXTRA_TIME' });
    } finally {
      setBusy(false);
    }
  };

  const handleGrant = async () => {
    if (busy || !isRequested || !hasCapRemaining) return;
    setBusy(true);
    try {
      await onAction({ type: 'GRANT_EXTRA_TIME' });
    } finally {
      setBusy(false);
    }
  };

  // Active player: can request extra time from opponents
  if (isMyTurn) {
    if (!hasCapRemaining && !isRequested) return null;

    const activeOpponentCanGrant = Object.values(gameState.players).some(
      (p) => !p.isBankrupt && p.id !== myPlayerId && !extensions.grantedBy.includes(p.id),
    );
    if (!activeOpponentCanGrant && !isRequested) return null;

    const title = isRequested
      ? `Waiting for another player to grant +${unitLabel} extra time`
      : `Request +${unitLabel} extra time from other players`;

    return (
      <button
        type="button"
        className="btn btn-secondary btn-xs grant-time-btn"
        onClick={() => void handleRequest()}
        disabled={busy || isRequested}
        aria-label={title}
        title={title}
        style={compact ? { padding: '0 7px', minHeight: 30, fontSize: '0.68rem', gap: 4 } : undefined}
      >
        <ClockIcon size={12} />
        <span>{isRequested ? (compact ? 'Asked…' : `Asked +${unitLabel}…`) : `+${unitLabel}?`}</span>
      </button>
    );
  }

  // Non-active players: ONLY show button when the active player has requested extra time
  const grantedThisTurn = extensions.grantedBy.includes(myPlayerId);
  if (!isRequested || grantedThisTurn || !hasCapRemaining) return null;

  const grantTitle = `${currentPlayer.nickname} requested extra time — click to grant +${unitLabel}`;

  return (
    <button
      type="button"
      className="btn btn-warning btn-xs grant-time-btn"
      onClick={() => void handleGrant()}
      disabled={busy}
      aria-label={grantTitle}
      title={grantTitle}
      style={compact ? { padding: '0 7px', minHeight: 30, fontSize: '0.68rem', gap: 4 } : undefined}
    >
      <ClockIcon size={12} />
      <span>{`Give +${unitLabel}`}</span>
    </button>
  );
});
