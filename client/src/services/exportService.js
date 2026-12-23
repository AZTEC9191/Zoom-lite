/**
 * Exports shared meeting session notes as a downloadable .txt or .md file.
 */
export function exportNotesFile({ content, meetingTitle, meetingId, format = 'md' }) {
  const safeSlug = String(meetingTitle || 'zoom-lite-notes')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const ext = format === 'txt' ? 'txt' : 'md';
  const filename = `${safeSlug || 'meeting'}-${meetingId || 'notes'}-${dateStamp}.${ext}`;

  const output =
    format === 'txt'
      ? content
          .replace(/^#{1,6}\s+/gm, '')
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/^- \[ \] /gm, '[ ] ')
      : content;

  const mimeType =
    format === 'txt' ? 'text/plain;charset=utf-8' : 'text/markdown;charset=utf-8';

  const blob = new Blob([output], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return filename;
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

function fmtTime(ts) {
  return new Date(ts || Date.now()).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Exports a live English transcript or saved Meeting Summary as .txt or .md.
 */
export function exportSummaryFile(summaryRecord, format = 'txt') {
  if (!summaryRecord) return null;
  const safeSlug = String(summaryRecord.topic || 'meeting-summary')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const dateStamp = new Date(summaryRecord.createdAt || Date.now()).toISOString().slice(0, 10);
  const isMd = format === 'md';
  const filename = `${safeSlug || 'meeting'}-transcript-${dateStamp}.${isMd ? 'md' : 'txt'}`;

  const s = summaryRecord.summary || {};
  const stats = s.stats || {};
  const transcript = summaryRecord.transcript || [];
  const chat = summaryRecord.chatMessages || [];
  const actionItems = s.actionItems || [];
  const questions = s.questions || [];
  const topics = s.keyTopics || [];

  const lines = [];
  if (isMd) {
    lines.push(`# ${summaryRecord.topic}`);
    lines.push('');
    lines.push(`- **Meeting ID:** ${summaryRecord.formattedId || summaryRecord.meetingId}`);
    lines.push(`- **Host:** ${summaryRecord.hostName}`);
    lines.push(`- **Date:** ${new Date(summaryRecord.createdAt).toLocaleString()}`);
    lines.push(`- **Duration:** ${stats.durationLabel || '—'}`);
    lines.push(`- **Participants:** ${(summaryRecord.participants || []).join(', ') || summaryRecord.hostName}`);
    lines.push('');
    lines.push('## Summary');
    lines.push(s.overview || 'No summary generated.');
    if (topics.length > 0) {
      lines.push('');
      lines.push(`**Key Topics:** ${topics.join(', ')}`);
    }
    if (actionItems.length > 0) {
      lines.push('');
      lines.push('## Detected Action Items');
      actionItems.forEach((a) => lines.push(`- [ ] ${a.text} *(${a.speaker})*`));
    }
    if (questions.length > 0) {
      lines.push('');
      lines.push('## Questions Asked');
      questions.forEach((q) => lines.push(`- **${q.speaker}:** ${q.text}`));
    }
    lines.push('');
    lines.push('## Full English Transcript (Speech-to-Text)');
    if (transcript.length === 0) {
      lines.push('_No spoken English captions were captured._');
    } else {
      transcript.forEach((t) =>
        lines.push(`- \`[${fmtTime(t.timestamp)}]\` **${t.speakerName}:** ${t.text}`),
      );
    }
    if (chat.length > 0) {
      lines.push('');
      lines.push('## Meeting Chat Log');
      chat.forEach((m) =>
        lines.push(`- \`[${fmtTime(m.timestamp)}]\` **${m.senderName}:** ${m.text}`),
      );
    }
  } else {
    lines.push(`${summaryRecord.topic}`);
    lines.push('='.repeat(Math.min(60, (summaryRecord.topic || 'Meeting').length + 4)));
    lines.push(`Meeting ID: ${summaryRecord.formattedId || summaryRecord.meetingId}`);
    lines.push(`Host: ${summaryRecord.hostName}`);
    lines.push(`Date: ${new Date(summaryRecord.createdAt).toLocaleString()}`);
    lines.push(`Duration: ${stats.durationLabel || '—'}`);
    lines.push(`Participants: ${(summaryRecord.participants || []).join(', ') || summaryRecord.hostName}`);
    lines.push('');
    lines.push('SUMMARY');
    lines.push(s.overview || 'No summary generated.');
    if (topics.length > 0) lines.push(`Key Topics: ${topics.join(', ')}`);
    if (actionItems.length > 0) {
      lines.push('');
      lines.push('DETECTED ACTION ITEMS');
      actionItems.forEach((a) => lines.push(`[ ] ${a.text} (${a.speaker})`));
    }
    if (questions.length > 0) {
      lines.push('');
      lines.push('QUESTIONS ASKED');
      questions.forEach((q) => lines.push(`- ${q.speaker}: ${q.text}`));
    }
    lines.push('');
    lines.push('FULL ENGLISH TRANSCRIPT (SPEECH-TO-TEXT)');
    if (transcript.length === 0) {
      lines.push('(No spoken English captions were captured.)');
    } else {
      transcript.forEach((t) =>
        lines.push(`[${fmtTime(t.timestamp)}] ${t.speakerName}: ${t.text}`),
      );
    }
    if (chat.length > 0) {
      lines.push('');
      lines.push('MEETING CHAT LOG');
      chat.forEach((m) =>
        lines.push(`[${fmtTime(m.timestamp)}] ${m.senderName}: ${m.text}`),
      );
    }
  }

  return downloadBlob(
    lines.join('\n'),
    filename,
    isMd ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
  );
}

/**
 * Quick export straight from the live in-meeting transcript list.
 */
export function exportLiveTranscript({ transcript = [], messages = [], roomState, format = 'txt' }) {
  const pseudoSummary = {
    topic: roomState?.title || 'Zoom Lite Meeting',
    meetingId: roomState?.id || 'session',
    formattedId: roomState?.formattedId || roomState?.id || 'session',
    hostName: 'Meeting Host',
    createdAt: roomState?.startedAt || Date.now(),
    participants: [],
    summary: {
      overview: `Live English transcript exported during the meeting (${transcript.length} spoken lines).`,
      stats: { durationLabel: 'Live session' },
      keyTopics: [],
      actionItems: [],
      questions: [],
    },
    transcript,
    chatMessages: (messages || []).filter((m) => !m.isSystem),
  };
  return exportSummaryFile(pseudoSummary, format);
}
