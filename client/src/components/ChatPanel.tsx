import type { ChatChannel, ChatMessage } from '@capitalloop/shared';
import { useEffect, useRef, useState } from 'react';
import {
  isCrazyGamesChatDisabled,
  subscribeCrazyGamesChatDisabled,
} from '../services/crazyGamesSdk';

interface ChatPanelTeamInfo {
  id: string;
  name: string;
  color: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (text: string, channel?: ChatChannel) => Promise<boolean>;
  isTeamMode?: boolean;
  myTeam?: ChatPanelTeamInfo | null;
}

const QUICK_EMOJIS: readonly string[] = ['👍', '🔥', '😂', '😮', '👏', '😎', '😭', '🤝'];

const GENERAL_QUICK_PHRASES: readonly string[] = [
  'Good luck!',
  'Nice move!',
  'Great trade!',
  "Let's trade!",
  'Close one!',
  'Big rent!',
  'Well played!',
  'Good game!',
  'Oops!',
  'Your turn!',
];

const TEAM_QUICK_PHRASES: readonly string[] = [
  'Build that set!',
  'Swap properties?',
  'Save cash!',
  'Great teamwork!',
];

const SEND_COOLDOWN_MS = 1200;

export function ChatPanel({
  messages,
  onSend,
  isTeamMode = false,
  myTeam = null,
}: ChatPanelProps) {
  const [sending, setSending] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const [channel, setChannel] = useState<ChatChannel>('ALL');
  const [chatDisabledByPlatform, setChatDisabledByPlatform] = useState<boolean>(() =>
    isCrazyGamesChatDisabled(),
  );
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const cooldownTimerRef = useRef<number | null>(null);

  const canUseTeamChat = Boolean(isTeamMode && myTeam);
  const activeChannel: ChatChannel = canUseTeamChat ? channel : 'ALL';

  useEffect(() => {
    return subscribeCrazyGamesChatDisabled(setChatDisabledByPlatform);
  }, []);

  useEffect(() => {
    if (!canUseTeamChat && channel !== 'ALL') {
      setChannel('ALL');
    }
  }, [canUseTeamChat, channel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current !== null) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const handleQuickSend = async (phrase: string) => {
    if (chatDisabledByPlatform || sending || coolingDown) return;
    setSending(true);
    try {
      const ok = await onSend(phrase, activeChannel);
      if (ok) {
        setCoolingDown(true);
        cooldownTimerRef.current = window.setTimeout(() => {
          setCoolingDown(false);
          cooldownTimerRef.current = null;
        }, SEND_COOLDOWN_MS);
      }
    } finally {
      setSending(false);
    }
  };

  if (chatDisabledByPlatform) {
    return (
      <div className="panel-card chat-panel">
        <div className="section-heading">
          <span>Quick Chat</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Disabled</span>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '18px 12px',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}
        >
          Chat is disabled by platform settings.
        </div>
      </div>
    );
  }

  const phrasesToShow =
    activeChannel === 'TEAM'
      ? [...TEAM_QUICK_PHRASES, ...GENERAL_QUICK_PHRASES]
      : GENERAL_QUICK_PHRASES;

  const isDisabled = sending || coolingDown;

  return (
    <div className="panel-card chat-panel">
      <div className="section-heading">
        <span>Quick Chat</span>
        {canUseTeamChat && myTeam ? (
          <div
            role="group"
            aria-label="Chat channel"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              padding: 2,
              borderRadius: 8,
              background: 'var(--bg-surface-muted, rgba(148, 163, 184, 0.14))',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setChannel('ALL')}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '2px 8px',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: activeChannel === 'ALL' ? 'var(--accent)' : 'transparent',
                color: activeChannel === 'ALL' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setChannel('TEAM')}
              title={`Private quick chat visible only to ${myTeam.name}`}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '2px 8px',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: activeChannel === 'TEAM' ? myTeam.color : 'transparent',
                color: activeChannel === 'TEAM' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Team
            </button>
          </div>
        ) : (
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Safe Mode</span>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', textAlign: 'center', marginTop: 12 }}>
            Tap a reaction or quick phrase below
          </div>
        ) : (
          messages.map((msg) => {
            const isTeamMsg = msg.channel === 'TEAM';
            const teamAccent = myTeam?.color ?? '#7c3aed';
            return (
              <div
                key={msg.id}
                className={`chat-bubble ${msg.isSystem ? 'system' : ''}`}
                style={
                  isTeamMsg
                    ? {
                        borderLeft: `3px solid ${teamAccent}`,
                        background: 'rgba(124, 58, 237, 0.12)',
                      }
                    : undefined
                }
              >
                {isTeamMsg && (
                  <span
                    style={{
                      display: 'inline-block',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      color: '#ffffff',
                      background: teamAccent,
                      padding: '1px 5px',
                      borderRadius: 4,
                      marginRight: 6,
                      verticalAlign: 'middle',
                    }}
                  >
                    TEAM
                  </span>
                )}
                {!msg.isSystem && (
                  <strong style={{ color: msg.senderColor, marginRight: 6 }}>
                    {msg.senderName}:
                  </strong>
                )}
                <span>{msg.text}</span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* QUICK EMOJI REACTIONS + PRESET PHRASES (NO FREE-TEXT INPUT) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          paddingTop: 6,
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div
          role="group"
          aria-label="Emoji reactions"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
            gap: 4,
          }}
        >
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              disabled={isDisabled}
              onClick={() => void handleQuickSend(emoji)}
              aria-label={`Send reaction ${emoji}`}
              style={{
                border: '1px solid rgba(167, 139, 250, 0.28)',
                borderRadius: 8,
                background: 'rgba(124, 58, 237, 0.14)',
                padding: '5px 0',
                fontSize: '0.95rem',
                lineHeight: 1,
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                opacity: isDisabled ? 0.5 : 1,
                transition: 'transform 120ms ease, background 120ms ease',
              }}
            >
              {emoji}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Quick chat phrases"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 4,
            maxHeight: 112,
            overflowY: 'auto',
            paddingRight: 2,
          }}
        >
          {phrasesToShow.map((phrase) => {
            const isTeamPhrase = TEAM_QUICK_PHRASES.includes(phrase);
            const borderColor =
              activeChannel === 'TEAM' && myTeam && isTeamPhrase
                ? myTeam.color
                : 'rgba(34, 211, 238, 0.25)';

            return (
              <button
                key={phrase}
                type="button"
                disabled={isDisabled}
                onClick={() => void handleQuickSend(phrase)}
                style={{
                  border: `1px solid ${borderColor}`,
                  borderRadius: 8,
                  background:
                    activeChannel === 'TEAM' && isTeamPhrase
                      ? 'rgba(124, 58, 237, 0.2)'
                      : 'rgba(15, 23, 42, 0.42)',
                  color: 'var(--text-primary)',
                  padding: '6px 7px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  opacity: isDisabled ? 0.5 : 1,
                }}
              >
                {phrase}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
