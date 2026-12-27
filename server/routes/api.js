const express = require('express');
const crypto = require('crypto');
const roomStore = require('../store/roomStore');
const summaryStore = require('../store/summaryStore');
const { ICE_SERVERS, DEMO_PASSWORD } = require('../config');
const { normalizeMeetingId } = require('../utils/meetingId');

const router = express.Router();

function verifyDemoPassword(input = '') {
  const expected = Buffer.from(String(DEMO_PASSWORD), 'utf8');
  const provided = Buffer.from(String(input), 'utf8');
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}

router.post('/auth/login', (req, res) => {
  const { email = '', name = '', password = '', provider = 'Email' } = req.body || {};
  if (!String(email).trim()) {
    return res.status(400).json({ ok: false, error: 'Email or username is required.' });
  }
  if (!verifyDemoPassword(password)) {
    return res.status(401).json({
      ok: false,
      error: 'Incorrect demo password. Please contact the host for access.',
    });
  }
  return res.json({
    ok: true,
    user: {
      email: String(email).trim(),
      name: String(name).trim() || String(email).split('@')[0],
      provider,
    },
  });
});

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'zoom-lite-server',
    timestamp: Date.now(),
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

router.get('/config', (_req, res) => {
  res.json({
    iceServers: ICE_SERVERS,
  });
});

router.get('/rooms', (_req, res) => {
  res.json({
    rooms: roomStore.listRooms(),
  });
});

router.post('/rooms', (req, res) => {
  const { meetingId, title, passcode, hostName, hostEmail, scheduledFor, requirePasscode } =
    req.body || {};

  const room = roomStore.createRoom({
    meetingId,
    title,
    passcode,
    hostName,
    hostEmail,
    scheduledFor,
    requirePasscode,
  });

  res.status(201).json({
    room: {
      ...roomStore.serializeRoomSummary(room),
      passcode: room.passcode,
    },
  });
});

router.post('/rooms/validate', (req, res) => {
  const { meetingId, passcode = '' } = req.body || {};
  const normalized = normalizeMeetingId(meetingId);

  if (!normalized || normalized.length < 6) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a valid Meeting ID (at least 6 digits).',
    });
  }

  const room = roomStore.getRoom(normalized);
  if (!room) {
    // Allow ad-hoc room joining when no passcode was configured
    return res.json({
      ok: true,
      exists: false,
      meetingId: normalized,
    });
  }

  if (room.passcode && room.passcode.toLowerCase() !== String(passcode).trim().toLowerCase()) {
    return res.status(403).json({
      ok: false,
      requiresPasscode: true,
      error: 'Incorrect meeting passcode. Please try again.',
    });
  }

  return res.json({
    ok: true,
    exists: true,
    room: roomStore.serializeRoomSummary(room),
  });
});

// Meeting Summaries & Exported Transcripts API
router.get('/summaries', (req, res) => {
  const { scope = 'mine', search = '', from = '', to = '' } = req.query;
  res.json({
    summaries: summaryStore.list({ scope, search, fromDate: from, toDate: to }),
  });
});

router.get('/summaries/:id', (req, res) => {
  const item = summaryStore.getById(req.params.id);
  if (!item) return res.status(404).json({ ok: false, error: 'Summary not found.' });
  return res.json({ summary: item });
});

router.post('/summaries/:id/trash', (req, res) => {
  const item = summaryStore.setTrashed(req.params.id, true);
  if (!item) return res.status(404).json({ ok: false, error: 'Summary not found.' });
  return res.json({ ok: true, summary: item });
});

router.post('/summaries/:id/restore', (req, res) => {
  const item = summaryStore.setTrashed(req.params.id, false);
  if (!item) return res.status(404).json({ ok: false, error: 'Summary not found.' });
  return res.json({ ok: true, summary: item });
});

router.delete('/summaries/:id', (req, res) => {
  const deleted = summaryStore.deleteForever(req.params.id);
  if (!deleted) return res.status(404).json({ ok: false, error: 'Summary not found.' });
  return res.json({ ok: true });
});

module.exports = router;
