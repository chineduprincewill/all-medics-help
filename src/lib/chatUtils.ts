// Shared constants and helpers for chat components (OrderChat, PayoutChat)

export const EMOJI_LIST = [
  '😊','😂','❤️','👍','🙏','😭','😍','🤔','😅','🎉','🔥','💪','😢','👋','✅',
  '💯','🤣','😎','🥰','😁','🙌','💬','📌','⚡','🌟','😔','🤝','💡','👏','😤',
];

export const LANGUAGES = [
  { code: 'en', label: 'English' }, { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' }, { code: 'ar', label: 'Arabic' },
  { code: 'ha', label: 'Hausa' }, { code: 'yo', label: 'Yoruba' },
  { code: 'ig', label: 'Igbo' }, { code: 'pt', label: 'Portuguese' },
  { code: 'de', label: 'German' }, { code: 'zh', label: 'Chinese' },
];

export function msgTime(dateString: string) {
  const d = new Date(dateString);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const isToday = d.toDateString() === today.toDateString();
  const isYesterday = d.toDateString() === yesterday.toDateString();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (isToday) return time;
  if (isYesterday) return `Yesterday ${time}`;
  return `${d.toLocaleString('en', { month: 'short' })} ${d.getDate()}, ${time}`;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_role: string;
  message: string;
  read_at: string | null;
  created_at: string;
  sender_name: string;
  reply_to_id: string | null;
  reply_to_sender_name: string;
  reply_to_message: string;
  media_url: string | null;
  media_type: string | null;
  file_name: string | null;
  file_size: number | null;
}

export async function translateText(text: string, fromLang: string, toLang: string): Promise<string> {
  if (fromLang === toLang) return 'Source and target language are the same.';
  const pair = fromLang === 'autodetect' ? `autodetect|${toLang}` : `${fromLang}|${toLang}`;
  const res = await fetch(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${pair}`
  );
  const json = await res.json();
  return json?.responseData?.translatedText || 'Translation unavailable';
}
