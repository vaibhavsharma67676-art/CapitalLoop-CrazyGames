import {
  CHAT_MAX_LENGTH,
  type ChatChannel,
  type ChatMessage,
} from '@capitalloop/shared';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { SendIcon } from '../assets/icons';
import { cgIsChatDisabled, cgSubscribeSettings } from '../services/crazyGamesSdk';
import '../styles/studio-tokens-chat.css';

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

const QUICK_EMOJIS: readonly string[] = ['🔥', '😂', '😎', '👏', '🤝', '💰'];

const QUICK_PHRASES: readonly string[] = [
  'Good luck!',
  'Nice roll!',
  "Let's trade!",
  'Big rent!',
  'Close call!',
  'Well played!',
];

const CLIENT_LINK_REGEX =
  /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|xyz|io|gg|tv|me|co|in|site|app|online)\b)/i;

function getMessageTimestamp(msg: ChatMessage): string {
  const raw =
    (msg as { createdAt?: number; timestamp?: number; sentAt?: number }).createdAt ??
    (msg as { timestamp?: number }).timestamp ??
    (msg as { sentAt?: number }).sentAt;

  if (typeof raw !== 'number' || !Number.isFinite(raw)) return '';
  try {
    const d = new Date(raw);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function QuickSmileIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <line x1="9" x2="9.01" y1="9" y2="9" />
      <line x1="15" x2="15.01" y1="9" y2="9" />
    </svg>
  );
}

function MuteSmallIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <line x1="22" x2="16" y1="9" y2="15" />
      <line x1="16" x2="22" y1="9" y2="15" />
    </svg>
  );
}

export function ChatPanel({
  messages,
  onSend,
  isTeamMode = false,
  myTeam = null,
}: ChatPanelProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [channel, setChannel] = useState<ChatChannel>('ALL');
  const [quickOpen, setQuickOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unreadWhileCollapsed, setUnreadWhileCollapsed] = useState(0);
  const [mutedSenderIds, setMutedSenderIds] = useState<Set<string>>(() => new Set());
  const [localError, setLocalError] = useState<string | null>(null);
  const [platformDisabled, setPlatformDisabled] = useState<boolean>(() => cgIsChatDisabled());

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef<number>(messages.length);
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
    const added = messages.length - prevCountRef.current;
    prevCountRef.current = messages.length;
    if (added > 0 && collapsed) {
      setUnreadWhileCollapsed((prev) => prev + added);
    }
    if (!collapsed) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, collapsed]);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current !== null) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const visibleMessages = useMemo(
    () =>
      messages.filter((msg) => {
        if (msg.isSystem) return true;
        return !mutedSenderIds.has(msg.senderId);
      }),
    [messages, mutedSenderIds],
  );

  if (platformDisabled) {
    return null;
  }

  const triggerSend = async (rawContent: string, clearInput: boolean) => {
    const trimmed = rawContent.trim();
    if (!trimmed || sending || cooldown) return;

    if (CLIENT_LINK_REGEX.test(trimmed)) {
      setLocalError('External links are disabled in chat.');
      return;
    }

    setLocalError(null);
    setSending(true);
    try {
      const ok = await onSend(trimmed, activeChannel);
      if (ok) {
        if (clearInput) setText('');
        setCooldown(true);
        if (cooldownTimerRef.current !== null) {
          window.clearTimeout(cooldownTimerRef.current);
        }
        cooldownTimerRef.current = window.setTimeout(() => {
          setCooldown(false);
          cooldownTimerRef.current = null;
        }, 700);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void triggerSend(text, true);
  };

  const handleMuteSender = (senderId: string) => {
    setMutedSenderIds((prev) => {
      const next = new Set(prev);
      next.add(senderId);
      return next;
    });
  };

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (!next) setUnreadWhileCollapsed(0);
      return next;
    });
  };

  return (
    <div className={`panel-card chat-panel st-chat-panel ${collapsed ? 'is-collapsed' : ''}`}>
      {/* Header */}
      <div className="section-heading st-chat-header">
        <div className="st-chat-title-group">
          <span>Room Chat</span>
          {collapsed && unreadWhileCollapsed > 0 && (
            <span className="st-chat-unread-badge">{unreadWhileCollapsed}</span>
          )}
        </div>

        <div className="st-chat-header-controls">
          {mutedSenderIds.size > 0 && !collapsed && (
            <button
              type="button"
              className="st-chat-unmute-pill"
              onClick={() => setMutedSenderIds(new Set())}
              title="Unmute all muted players"
            >
              Muted ({mutedSenderIds.size}) ✕
            </button>
          )}

          {canUseTeamChat && myTeam && !collapsed && (
            <div className="st-chat-channel-toggle" role="group" aria-label="Chat channel">
              <button
                type="button"
                className={activeChannel === 'ALL' ? 'is-active' : ''}
                onClick={() => setChannel('ALL')}
              >
                All
              </button>
              <button
                type="button"
                className={activeChannel === 'TEAM' ? 'is-active' : ''}
                style={activeChannel === 'TEAM' ? { background: myTeam.color } : undefined}
                onClick={() => setChannel('TEAM')}
                title={`Private chat visible only to ${myTeam.name}`}
              >
                Team
              </button>
            </div>
          )}

          <button
            type="button"
            className="st-chat-collapse-btn"
            onClick={handleToggleCollapse}
            aria-label={collapsed ? 'Expand room chat' : 'Minimize room chat'}
            title={collapsed ? 'Expand chat' : 'Minimize chat'}
          >
            {collapsed ? '▸' : '▾'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Message History */}
          <div className="chat-messages st-chat-messages">
            {visibleMessages.length === 0 ? (
              <div className="st-chat-empty">
                No messages yet — say hello or send a quick reaction.
              </div>
            ) : (
              visibleMessages.map((msg) => {
                const isTeamMsg = msg.channel === 'TEAM';
                const teamAccent = myTeam?.color ?? '#ff6b5b';
                const timeStr = getMessageTimestamp(msg);
                const initial = (msg.senderName || '?').slice(0, 1).toUpperCase();

                return (
                  <div
                    key={msg.id}
                    className={`chat-bubble st-chat-row ${msg.isSystem ? 'system' : ''}`}
                    style={
                      isTeamMsg
                        ? {
                            borderLeft: `3px solid ${teamAccent}`,
                            background: 'rgba(255, 107, 91, 0.08)',
                          }
                        : undefined
                    }
                  >
                    {!msg.isSystem && (
                      <div className="st-chat-meta">
                        <span className="st-chat-author">
                          <span
                            className="st-chat-avatar"
                            style={{ background: msg.senderColor || '#ff6b5b' }}
                            aria-hidden="true"
                          >
                            {initial}
                          </span>
                          {isTeamMsg && (
                            <span className="st-chat-team-tag" style={{ background: teamAccent }}>
                              TEAM
                            </span>
                          )}
                          <strong style={{ color: msg.senderColor }}>{msg.senderName}</strong>
                        </span>

                        <span className="st-chat-meta-right">
                          {timeStr && <span className="st-chat-time">{timeStr}</span>}
                          <button
                            type="button"
                            className="st-chat-mute-btn"
                            onClick={() => handleMuteSender(msg.senderId)}
                            title={`Mute ${msg.senderName}`}
                            aria-label={`Mute ${msg.senderName}`}
                          >
                            <MuteSmallIcon />
                          </button>
                        </span>
                      </div>
                    )}

                    <div className="st-chat-body">{msg.text}</div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Optional Toggleable Quick Phrases & Emoji Tray */}
          {quickOpen && (
            <div className="st-quick-tray" aria-label="Quick reactions">
              <div className="st-quick-emojis">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    disabled={sending || cooldown}
                    onClick={() => void triggerSend(emoji, false)}
                    aria-label={`Send ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="st-quick-phrases">
                {QUICK_PHRASES.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    disabled={sending || cooldown}
                    onClick={() => void triggerSend(phrase, false)}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          )}

          {localError && <div className="st-chat-error">{localError}</div>}

          {/* Full Text Chat Composer */}
          <form className="chat-input-form st-chat-composer" onSubmit={handleSubmit}>
            <button
              type="button"
              className={`st-chat-quick-toggle ${quickOpen ? 'is-open' : ''}`}
              onClick={() => setQuickOpen((v) => !v)}
              title="Quick phrases & emojis"
              aria-label="Toggle quick phrases and emojis"
              aria-expanded={quickOpen}
            >
              <QuickSmileIcon size={15} />
            </button>

            <input
              type="text"
              className="input-field st-chat-input"
              placeholder={
                activeChannel === 'TEAM' && myTeam
                  ? `Message ${myTeam.name}…`
                  : 'Type a message…'
              }
              value={text}
              maxLength={CHAT_MAX_LENGTH}
              onChange={(e) => {
                setText(e.target.value);
                if (localError) setLocalError(null);
              }}
              style={
                activeChannel === 'TEAM' && myTeam
                  ? { borderColor: myTeam.color }
                  : undefined
              }
            />

            <button
              type="submit"
              className="btn btn-primary btn-sm st-chat-send-btn"
              disabled={sending || cooldown || text.trim().length === 0}
              aria-label={activeChannel === 'TEAM' ? 'Send team message' : 'Send message'}
              style={
                activeChannel === 'TEAM' && myTeam
                  ? { background: myTeam.color, borderColor: myTeam.color }
                  : undefined
              }
            >
              <SendIcon size={14} />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
