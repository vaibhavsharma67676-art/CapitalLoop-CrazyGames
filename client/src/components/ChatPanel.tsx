import {
  type ChatChannel,
  type ChatMessage,
} from '@capitalloop/shared';
import { useEffect, useRef, useState } from 'react';
import { cgIsChatDisabled, cgSubscribeSettings } from '../services/crazyGamesSdk';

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

const QUICK_PHRASES: ReadonlyArray<string> = [
  'Good luck! 🍀',
  'Nice roll! 🎲',
  "Let's trade! 🤝",
  'Big rent! 💸',
  'Close call! 😅',
  'Well played! 🏆',
];

const QUICK_EMOJIS: ReadonlyArray<string> = ['🔥', '😂', '😎', '😱', '👏', '💰'];

export function ChatPanel({
  messages,
  onSend,
  isTeamMode = false,
  myTeam = null,
}: ChatPanelProps) {
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [channel, setChannel] = useState<ChatChannel>('ALL');
  const [platformDisabled, setPlatformDisabled] = useState<boolean>(() => cgIsChatDisabled());
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const cooldownTimerRef = useRef<number | null>(null);

  const canUseTeamChat = Boolean(isTeamMode && myTeam);
  const activeChannel: ChatChannel = canUseTeamChat ? channel : 'ALL';

  useEffect(() => {
    setPlatformDisabled(cgIsChatDisabled());
    return cgSubscribeSettings((settings) => {
      if (typeof settings.disableChat === 'boolean') {
        setPlatformDisabled(settings.disableChat);
      }
    });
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

  if (platformDisabled) {
    return null;
  }

  const handleQuickSend = async (phrase: string) => {
    if (sending || cooldown) return;
    setSending(true);
    try {
      const ok = await onSend(phrase, activeChannel);
      if (ok) {
        setCooldown(true);
        if (cooldownTimerRef.current !== null) {
          window.clearTimeout(cooldownTimerRef.current);
        }
        cooldownTimerRef.current = window.setTimeout(() => {
          setCooldown(false);
          cooldownTimerRef.current = null;
        }, 1200);
      }
    } finally {
      setSending(false);
    }
  };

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
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Safe Presets</span>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem', textAlign: 'center', marginTop: 10 }}>
            Tap a quick reaction below
          </div>
        ) : (
          messages.map((msg) => {
            const isTeamMsg = msg.channel === 'TEAM';
            const teamAccent = myTeam?.color ?? '#8b5cf6';
            return (
              <div
                key={msg.id}
                className={`chat-bubble ${msg.isSystem ? 'system' : ''}`}
                style={
                  isTeamMsg
                    ? {
                        borderLeft: `3px solid ${teamAccent}`,
                        background: 'rgba(139, 92, 246, 0.1)',
                      }
                    : undefined
                }
              >
                {isTeamMsg && (
                  <span
                    style={{
                      display: 'inline-block',
                      fontSize: '0.6rem',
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

      <div className="cg-quick-chat-dock" aria-label="Quick chat reactions">
        <div className="cg-quick-emoji-row">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="cg-quick-emoji-btn"
              disabled={sending || cooldown}
              onClick={() => void handleQuickSend(emoji)}
              aria-label={`Send ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

        <div className="cg-quick-phrase-grid">
          {QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              className="cg-quick-phrase-btn"
              disabled={sending || cooldown}
              onClick={() => void handleQuickSend(phrase)}
              style={
                activeChannel === 'TEAM' && myTeam
                  ? { borderColor: myTeam.color }
                  : undefined
              }
            >
              {phrase}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
