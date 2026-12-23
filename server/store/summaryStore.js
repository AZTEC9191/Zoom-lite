const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'summaries.json');

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'from', 'they', 'them', 'their', 'what', 'when',
  'where', 'which', 'will', 'would', 'could', 'should', 'can', 'about', 'into', 'more',
  'some', 'just', 'like', 'know', 'think', 'yeah', 'yes', 'okay', 'well', 'also', 'very',
  'here', 'there', 'then', 'than', 'been', 'being', 'does', 'did', 'doing', 'going',
  'got', 'get', 'let', 'lets', 'our', 'out', 'all', 'any', 'one', 'two', 'really',
  'make', 'made', 'said', 'say', 'now', 'its', 'how', 'who', 'why', 'too', 'want',
]);

const ACTION_PATTERNS = [
  /\b(need to|needs to|have to|has to|must|should|will|going to|let's|lets)\b/i,
  /\b(action item|todo|to-do|deadline|submit|send|upload|finish|complete|prepare|follow up|reminder|assign)\b/i,
];

function formatDurationText(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

/**
 * Lightweight deterministic English summary generator (no API keys / no GPU needed).
 */
function buildSmartSummary({ transcript = [], messages = [], questions = [], notes = '', durationMs = 0, participants = [] }) {
  const spokenLines = transcript.filter((t) => t && t.text && t.text.trim());
  const nonSystemChat = messages.filter((m) => !m.isSystem && m.text && m.text.trim());

  const combinedText = spokenLines.map((l) => l.text).join(' ');
  const words = combinedText
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

  const freq = new Map();
  for (const word of words) {
    freq.set(word, (freq.get(word) || 0) + 1);
  }
  const keyTopics = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));

  // Action items extracted from English speech + chat
  const actionItems = [];
  const seenActions = new Set();
  for (const entry of spokenLines) {
    if (ACTION_PATTERNS.some((re) => re.test(entry.text))) {
      const normalized = entry.text.trim();
      if (!seenActions.has(normalized.toLowerCase()) && normalized.length > 8) {
        seenActions.add(normalized.toLowerCase());
        actionItems.push({
          text: normalized,
          speaker: entry.speakerName,
          timestamp: entry.timestamp,
        });
      }
    }
  }
  for (const line of String(notes || '').split('\n')) {
    const m = line.match(/^\s*-\s*\[\s*\]\s+(.+)/);
    if (m && m[1].trim()) {
      const text = m[1].trim();
      if (!seenActions.has(text.toLowerCase())) {
        seenActions.add(text.toLowerCase());
        actionItems.push({ text, speaker: 'Notes', timestamp: Date.now() });
      }
    }
  }

  // Detected questions
  const detectedQuestions = [];
  for (const entry of spokenLines) {
    if (entry.text.trim().endsWith('?')) {
      detectedQuestions.push({
        text: entry.text.trim(),
        speaker: entry.speakerName,
        timestamp: entry.timestamp,
      });
    }
  }
  for (const q of questions) {
    detectedQuestions.push({
      text: q.text,
      speaker: q.authorName,
      timestamp: q.createdAt,
    });
  }

  // Build concise executive overview paragraph
  const wordCount = combinedText.trim() ? combinedText.trim().split(/\s+/).length : 0;
  let overview = '';
  if (spokenLines.length === 0 && nonSystemChat.length === 0) {
    overview = 'This meeting ended with no captured English speech transcript or chat messages.';
  } else {
    const topicPart = keyTopics.length > 0 ? ` Main topics discussed included ${keyTopics.slice(0, 4).join(', ')}.` : '';
    const actionPart = actionItems.length > 0 ? ` ${actionItems.length} potential action item${actionItems.length === 1 ? '' : 's'} were detected.` : '';
    overview = `A ${formatDurationText(durationMs)} session with ${participants.length || 1} participant${participants.length === 1 ? '' : 's'}. Captured ${spokenLines.length} spoken English line${spokenLines.length === 1 ? '' : 's'} (${wordCount} words) and ${nonSystemChat.length} chat message${nonSystemChat.length === 1 ? '' : 's'}.${topicPart}${actionPart}`;
  }

  return {
    overview,
    keyTopics,
    actionItems: actionItems.slice(0, 15),
    questions: detectedQuestions.slice(0, 15),
    highlights: spokenLines.slice(0, 5).map((l) => ({
      speaker: l.speakerName,
      text: l.text,
      timestamp: l.timestamp,
    })),
    stats: {
      durationMs,
      durationLabel: formatDurationText(durationMs),
      transcriptCount: spokenLines.length,
      wordCount,
      chatCount: nonSystemChat.length,
      participantCount: participants.length || 1,
    },
  };
}

class SummaryStore {
  constructor() {
    this.summaries = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.summaries = parsed;
        }
      }
    } catch (err) {
      console.warn('Could not read summaries.json, starting fresh:', err.message);
      this.summaries = [];
    }
  }

  persist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.summaries, null, 2), 'utf8');
    } catch (err) {
      console.warn('Could not save summaries.json:', err.message);
    }
  }

  saveFromRoom(room, { force = false } = {}) {
    if (!room) return null;

    const hasContent =
      (room.transcript && room.transcript.length > 0) ||
      (room.messages && room.messages.some((m) => !m.isSystem)) ||
      (room.questions && room.questions.length > 0);

    if (!force && !hasContent) return null;

    const startedAt = room.startedAt || room.createdAt || Date.now();
    const endedAt = Date.now();
    const durationMs = Math.max(0, endedAt - startedAt);
    const participants = Array.from(room.participantHistory || []);
    if (participants.length === 0) {
      for (const p of room.participants.values()) {
        participants.push(p.name);
      }
    }

    const sessionKey = `${room.id}-${startedAt}`;
    const existingIndex = this.summaries.findIndex((s) => s.sessionKey === sessionKey);

    const smart = buildSmartSummary({
      transcript: room.transcript || [],
      messages: room.messages || [],
      questions: room.questions || [],
      notes: room.notes?.content || '',
      durationMs,
      participants,
    });

    const record = {
      id: existingIndex >= 0 ? this.summaries[existingIndex].id : crypto.randomUUID(),
      sessionKey,
      meetingId: room.id,
      formattedId: room.formattedId,
      topic: room.title || `${room.hostName}'s Meeting`,
      hostName: room.hostName || 'Host',
      hostEmail: room.hostEmail || '',
      participants,
      startedAt,
      endedAt,
      createdAt: existingIndex >= 0 ? this.summaries[existingIndex].createdAt : Date.now(),
      updatedAt: Date.now(),
      isTrashed: existingIndex >= 0 ? this.summaries[existingIndex].isTrashed : false,
      shared: participants.length > 1,
      summary: smart,
      transcript: (room.transcript || []).slice(-500),
      chatMessages: (room.messages || []).filter((m) => !m.isSystem).slice(-300),
      questions: (room.questions || []).slice(-100),
      notes: room.notes?.content || '',
    };

    if (existingIndex >= 0) {
      this.summaries[existingIndex] = record;
    } else {
      this.summaries.unshift(record);
    }

    // Keep latest 100 summaries lightweight
    if (this.summaries.length > 100) {
      this.summaries = this.summaries.slice(0, 100);
    }

    this.persist();
    return record;
  }

  list({ scope = 'mine', search = '', fromDate = '', toDate = '' } = {}) {
    const q = String(search || '').trim().toLowerCase();
    const fromTs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toTs = toDate ? new Date(`${toDate}T23:59:59`).getTime() : null;

    return this.summaries
      .filter((s) => {
        if (scope === 'trash') return Boolean(s.isTrashed);
        if (s.isTrashed) return false;
        if (scope === 'shared') return Boolean(s.shared);
        return true;
      })
      .filter((s) => {
        if (!q) return true;
        return (
          s.topic.toLowerCase().includes(q) ||
          s.meetingId.includes(q.replace(/\s+/g, '')) ||
          s.formattedId.toLowerCase().includes(q) ||
          s.hostName.toLowerCase().includes(q)
        );
      })
      .filter((s) => {
        if (fromTs && s.createdAt < fromTs) return false;
        if (toTs && s.createdAt > toTs) return false;
        return true;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  getById(id) {
    return this.summaries.find((s) => s.id === id) || null;
  }

  setTrashed(id, trashed) {
    const item = this.getById(id);
    if (!item) return null;
    item.isTrashed = Boolean(trashed);
    item.updatedAt = Date.now();
    this.persist();
    return item;
  }

  deleteForever(id) {
    const idx = this.summaries.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.summaries.splice(idx, 1);
    this.persist();
    return true;
  }
}

module.exports = new SummaryStore();
