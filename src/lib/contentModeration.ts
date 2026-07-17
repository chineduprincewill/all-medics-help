// URL detection regex — matches http(s)://, www., and bare domain patterns
const URL_REGEX = /(?:https?:\/\/|www\.)\S+|(?:\b[a-zA-Z0-9-]+\.(?:com|org|net|io|co|gov|edu|info|biz|me|app|dev|xyz|ng|gh|za|ke|ug|rw|tz|cm|sn|ci)\b)/gi;

// Common profanity word list (stems only, case-insensitive whole-word match)
const PROFANITY_STEMS = [
  'fuck', 'fuk', 'f u c k', 'shit', 'sh1t', 'bitch', 'b1tch', 'asshole',
  'bastard', 'cunt', 'dick', 'pussy', 'cock', 'whore', 'slut', 'nigga',
  'nigger', 'faggot', 'retard', 'damn', 'hell', 'ass', 'piss', 'crap',
  'bollocks', 'wanker', 'twat', 'prick', 'arse', 'motherfucker', 'bullshit',
];

export function detectUrl(text: string): boolean {
  return URL_REGEX.test(text);
}

export function detectProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return PROFANITY_STEMS.some(word => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`).test(lower);
  });
}

export function moderateContent(text: string): { flagged: boolean; reason: string | null } {
  const hasUrl = detectUrl(text);
  const hasProfanity = detectProfanity(text);
  if (hasUrl && hasProfanity) return { flagged: true, reason: 'url_profanity' };
  if (hasUrl) return { flagged: true, reason: 'url' };
  if (hasProfanity) return { flagged: true, reason: 'profanity' };
  return { flagged: false, reason: null };
}
