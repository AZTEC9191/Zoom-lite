export const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';

export const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

export const REACTION_EMOJIS = ['👏', '👍', '❤️', '😂', '😮', '🎉'];

export const SIDEBAR_TABS = {
  PARTICIPANTS: 'participants',
  CHAT: 'chat',
  TRANSCRIPT: 'transcript',
  POLLS: 'polls',
  NOTES: 'notes',
};

export const AVATAR_COLORS = [
  'bg-blue-600',
  'bg-indigo-600',
  'bg-purple-600',
  'bg-pink-600',
  'bg-emerald-600',
  'bg-teal-600',
  'bg-orange-500',
  'bg-rose-600',
  'bg-cyan-600',
];

export function formatMeetingId(raw = '') {
  const digits = String(raw).replace(/\D/g, '').slice(0, 11);
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 11) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  }
  return digits.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
}

export function normalizeMeetingId(raw = '') {
  return String(raw).replace(/\D/g, '').slice(0, 11);
}

export function formatDuration(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}
