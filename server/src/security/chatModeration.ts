import { CHAT_MAX_LENGTH } from '@capitalloop/shared';

export type ChatModerationResult =
  | { ok: true; text: string }
  | { ok: false; code: 'VALIDATION_ERROR'; error: string };

const EXTERNAL_LINK_REGEX =
  /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|xyz|io|gg|tv|me|co|in|ru|uk|de|fr|site|app|online|shop|click|link)\b)/i;

const HTML_TAG_REGEX = /<[^>]*>/g;
const CONTROL_CHARS_REGEX = /[\u0000-\u001f\u007f]/g;
const MULTI_SPACE_REGEX = /\s{2,}/g;

// Word-boundary profanity list so normal words (e.g. "classic", "assess") are never falsely flagged
const PROFANITY_PATTERNS: readonly RegExp[] = [
  /\b(f+u+c+k+[a-z]*)\b/gi,
  /\b(s+h+i+t+[a-z]*)\b/gi,
  /\b(b+i+t+c+h+[a-z]*)\b/gi,
  /\b(a+s+s+h+o+l+e+s?)\b/gi,
  /\b(b+a+s+t+a+r+d+s?)\b/gi,
  /\b(d+i+c+k+h*e*a*d*s?)\b/gi,
  /\b(c+u+n+t+s?)\b/gi,
  /\b(w+h+o+r+e+s?)\b/gi,
  /\b(s+l+u+t+s?)\b/gi,
  /\b(n+i+g+g+[ae]+r*s?)\b/gi,
  /\b(f+a+g+g*o*t*s?)\b/gi,
  /\b(r+e+t+a+r+d+[a-z]*)\b/gi,
  /\b(k+y+s+)\b/gi,
  /\b(m+a+d+a+r+c+h+o+d+|b+h+e+n+c+h+o+d+|b+h+o+s+d+i+[a-z]*|c+h+u+t+i+y+a+|g+a+a*n+d+u*|h+a+r+a+m+i+|l+a+u+d+a+|l+o+d+a+|r+a+n+d+i+)\b/gi,
];

function maskWord(match: string): string {
  if (match.length <= 2) return '**';
  return `${match[0]}${'*'.repeat(Math.min(6, match.length - 1))}`;
}

export function moderateChatMessage(rawText: string): ChatModerationResult {
  const cleaned = rawText
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(HTML_TAG_REGEX, '')
    .replace(MULTI_SPACE_REGEX, ' ')
    .trim();

  if (cleaned.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Message cannot be empty.',
    };
  }

  if (cleaned.length > CHAT_MAX_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Message must be at most ${CHAT_MAX_LENGTH} characters.`,
    };
  }

  if (EXTERNAL_LINK_REGEX.test(cleaned)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'External links are not allowed in room chat.',
    };
  }

  let filtered = cleaned;
  for (const pattern of PROFANITY_PATTERNS) {
    filtered = filtered.replace(pattern, maskWord);
  }

  return { ok: true, text: filtered };
}
