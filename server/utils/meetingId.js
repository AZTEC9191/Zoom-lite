/**
 * Formats or generates Zoom-style 10-digit Meeting IDs (e.g. "362 467 8959").
 */
function normalizeMeetingId(raw = '') {
  return String(raw).replace(/\D/g, '').slice(0, 11);
}

function formatMeetingId(raw = '') {
  const digits = normalizeMeetingId(raw);
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 11) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  }
  return digits.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
}

function generateMeetingId() {
  const part1 = Math.floor(200 + Math.random() * 799);
  const part2 = Math.floor(100 + Math.random() * 899);
  const part3 = Math.floor(1000 + Math.random() * 8999);
  return `${part1}${part2}${part3}`;
}

function generatePasscode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

module.exports = {
  normalizeMeetingId,
  formatMeetingId,
  generateMeetingId,
  generatePasscode,
};
