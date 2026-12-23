const crypto = require('crypto');
const {
  normalizeMeetingId,
  formatMeetingId,
  generateMeetingId,
  generatePasscode,
} = require('../utils/meetingId');

/**
 * In-memory Room Repository.
 * Keeps all meeting state cleanly encapsulated so storage could later
 * be swapped for Redis or a database without touching socket handlers.
 */
class RoomStore {
  constructor() {
    this.rooms = new Map();
    this.socketToRoom = new Map();
  }

  createRoom({
    meetingId,
    title,
    passcode,
    hostName = 'Host',
    hostEmail = '',
    scheduledFor = null,
    requirePasscode = false,
  } = {}) {
    const id = normalizeMeetingId(meetingId) || generateMeetingId();
    if (this.rooms.has(id)) {
      const existing = this.rooms.get(id);
      if (title) existing.title = title;
      if (passcode !== undefined) existing.passcode = String(passcode).trim();
      return existing;
    }

    const room = {
      id,
      formattedId: formatMeetingId(id),
      title: (title && title.trim()) || `${hostName}'s Zoom Lite Meeting`,
      passcode:
        passcode !== undefined && String(passcode).trim() !== ''
          ? String(passcode).trim()
          : requirePasscode
            ? generatePasscode()
            : '',
      hostSocketId: null,
      hostEmail,
      hostName,
      createdAt: Date.now(),
      startedAt: null,
      scheduledFor,
      participants: new Map(), // socketId -> participant object
      participantHistory: new Set(), // unique names who attended
      messages: [],
      transcript: [], // finalized English speech-to-text entries
      polls: [],
      questions: [],
      notes: {
        content: `# Meeting Notes — ${title?.trim() || `${hostName}'s Meeting`}\nMeeting ID: ${formatMeetingId(id)}\nDate: ${new Date().toLocaleDateString()}\n\n## Agenda\n- \n\n## Key Takeaways\n- \n\n## Action Items\n- [ ] `,
        updatedBy: 'System',
        updatedAt: Date.now(),
        version: 1,
      },
      screenSharerId: null,
    };

    this.rooms.set(id, room);
    return room;
  }

  getRoom(meetingId) {
    const id = normalizeMeetingId(meetingId);
    return this.rooms.get(id) || null;
  }

  getOrCreateRoom(meetingId, defaults = {}) {
    const existing = this.getRoom(meetingId);
    if (existing) return existing;
    return this.createRoom({ meetingId, ...defaults });
  }

  deleteRoom(meetingId) {
    const id = normalizeMeetingId(meetingId);
    const room = this.rooms.get(id);
    if (!room) return false;
    for (const socketId of room.participants.keys()) {
      this.socketToRoom.delete(socketId);
    }
    return this.rooms.delete(id);
  }

  addParticipant(meetingId, socketId, profile) {
    const room = this.getOrCreateRoom(meetingId, {
      hostName: profile.name,
      hostEmail: profile.email || '',
    });

    if (!room.startedAt) {
      room.startedAt = Date.now();
    }

    const isFirstParticipant = room.participants.size === 0;
    const isCreator = Boolean(
      profile.isHostRequest ||
        (room.hostEmail && profile.email && room.hostEmail === profile.email),
    );
    const shouldBeHost = Boolean(isFirstParticipant || !room.hostSocketId || isCreator);

    if (shouldBeHost) {
      if (room.hostSocketId && room.participants.has(room.hostSocketId)) {
        room.participants.get(room.hostSocketId).isHost = false;
      }
      room.hostSocketId = socketId;
    }

    const participant = {
      socketId,
      name: (profile.name || 'Guest').trim(),
      email: profile.email || '',
      initials: (profile.name || 'Guest')
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      isHost: shouldBeHost,
      isAudioMuted: Boolean(profile.isAudioMuted),
      isVideoMuted: Boolean(profile.isVideoMuted),
      isHandRaised: false,
      isScreenSharing: false,
      joinedAt: Date.now(),
    };

    room.participants.set(socketId, participant);
    room.participantHistory.add(participant.name);
    this.socketToRoom.set(socketId, room.id);

    return { room, participant };
  }

  removeParticipant(socketId) {
    const meetingId = this.socketToRoom.get(socketId);
    if (!meetingId) return null;

    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(meetingId);
    if (!room) return null;

    const participant = room.participants.get(socketId);
    if (!participant) return null;

    room.participants.delete(socketId);

    if (room.screenSharerId === socketId) {
      room.screenSharerId = null;
    }

    let newHostSocketId = null;
    if (room.hostSocketId === socketId) {
      const next = room.participants.values().next().value;
      if (next) {
        next.isHost = true;
        room.hostSocketId = next.socketId;
        newHostSocketId = next.socketId;
      } else {
        room.hostSocketId = null;
      }
    }

    // Keep room metadata alive briefly for scheduled/empty rooms without wiping notes immediately
    // Delete only if room has zero participants and was created > 2 hours ago
    const twoHours = 2 * 60 * 60 * 1000;
    if (room.participants.size === 0 && Date.now() - room.createdAt > twoHours) {
      this.rooms.delete(meetingId);
    }

    return {
      room,
      participant,
      newHostSocketId,
    };
  }

  getRoomBySocket(socketId) {
    const meetingId = this.socketToRoom.get(socketId);
    if (!meetingId) return null;
    return this.rooms.get(meetingId) || null;
  }

  serializeRoomSummary(room) {
    return {
      id: room.id,
      formattedId: room.formattedId,
      title: room.title,
      hasPasscode: Boolean(room.passcode),
      hostName: room.hostName,
      participantCount: room.participants.size,
      createdAt: room.createdAt,
      startedAt: room.startedAt,
      scheduledFor: room.scheduledFor,
      active: room.participants.size > 0,
    };
  }

  serializeParticipants(room) {
    return Array.from(room.participants.values()).sort((a, b) => {
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
      if (a.isHandRaised !== b.isHandRaised) return a.isHandRaised ? -1 : 1;
      return a.joinedAt - b.joinedAt;
    });
  }

  serializeRoomState(room) {
    return {
      id: room.id,
      formattedId: room.formattedId,
      title: room.title,
      passcode: room.passcode,
      hostSocketId: room.hostSocketId,
      startedAt: room.startedAt,
      screenSharerId: room.screenSharerId,
      participants: this.serializeParticipants(room),
      messages: room.messages,
      transcript: room.transcript || [],
      polls: room.polls,
      questions: room.questions,
      notes: room.notes,
    };
  }

  addTranscriptEntry(room, { speakerSocketId, speakerName, text, timestamp }) {
    const cleanText = String(text || '').trim().slice(0, 1000);
    if (!cleanText) return null;
    if (!Array.isArray(room.transcript)) room.transcript = [];

    const entry = {
      id: crypto.randomUUID(),
      speakerSocketId,
      speakerName: speakerName || 'Speaker',
      text: cleanText,
      lang: 'en-US',
      timestamp: timestamp || Date.now(),
    };
    room.transcript.push(entry);
    if (room.transcript.length > 500) {
      room.transcript.shift();
    }
    return entry;
  }

  addMessage(room, { senderSocketId, senderName, text }) {
    const message = {
      id: crypto.randomUUID(),
      senderSocketId,
      senderName,
      text: String(text || '').trim().slice(0, 2000),
      timestamp: Date.now(),
      isSystem: senderSocketId === 'system',
    };
    if (!message.text) return null;
    room.messages.push(message);
    if (room.messages.length > 300) {
      room.messages.shift();
    }
    return message;
  }

  createPoll(room, { question, options, createdBy, createdBySocketId }) {
    const cleanOptions = (Array.isArray(options) ? options : [])
      .map((opt) => String(opt || '').trim())
      .filter(Boolean)
      .slice(0, 4);

    if (!question?.trim() || cleanOptions.length < 2) return null;

    const poll = {
      id: crypto.randomUUID(),
      question: question.trim().slice(0, 200),
      options: cleanOptions.map((label, idx) => ({
        id: `opt-${idx}-${Date.now()}`,
        label: label.slice(0, 100),
        votes: [], // array of voter socketIds
      })),
      createdBy,
      createdBySocketId,
      createdAt: Date.now(),
      isOpen: true,
    };

    room.polls.unshift(poll);
    return poll;
  }

  votePoll(room, { pollId, optionId, voterId }) {
    const poll = room.polls.find((p) => p.id === pollId);
    if (!poll || !poll.isOpen) return null;

    for (const option of poll.options) {
      option.votes = option.votes.filter((id) => id !== voterId);
    }

    const target = poll.options.find((o) => o.id === optionId);
    if (target) {
      target.votes.push(voterId);
    }
    return poll;
  }

  togglePollStatus(room, { pollId, isOpen }) {
    const poll = room.polls.find((p) => p.id === pollId);
    if (!poll) return null;
    poll.isOpen = Boolean(isOpen);
    return poll;
  }

  deletePoll(room, pollId) {
    const index = room.polls.findIndex((p) => p.id === pollId);
    if (index === -1) return false;
    room.polls.splice(index, 1);
    return true;
  }

  addQuestion(room, { text, authorName, authorSocketId }) {
    const cleanText = String(text || '').trim().slice(0, 400);
    if (!cleanText) return null;
    const question = {
      id: crypto.randomUUID(),
      text: cleanText,
      authorName,
      authorSocketId,
      upvotes: [authorSocketId],
      isAnswered: false,
      createdAt: Date.now(),
    };
    room.questions.unshift(question);
    return question;
  }

  upvoteQuestion(room, { questionId, voterId }) {
    const q = room.questions.find((item) => item.id === questionId);
    if (!q) return null;
    if (q.upvotes.includes(voterId)) {
      q.upvotes = q.upvotes.filter((id) => id !== voterId);
    } else {
      q.upvotes.push(voterId);
    }
    return q;
  }

  markQuestionAnswered(room, { questionId, isAnswered }) {
    const q = room.questions.find((item) => item.id === questionId);
    if (!q) return null;
    q.isAnswered = Boolean(isAnswered);
    return q;
  }

  updateNotes(room, { content, updatedBy }) {
    room.notes = {
      content: String(content ?? '').slice(0, 50000),
      updatedBy: updatedBy || 'Participant',
      updatedAt: Date.now(),
      version: room.notes.version + 1,
    };
    return room.notes;
  }

  listRooms() {
    return Array.from(this.rooms.values())
      .map((room) => this.serializeRoomSummary(room))
      .sort((a, b) => (b.active - a.active) || (b.createdAt - a.createdAt))
      .slice(0, 20);
  }
}

module.exports = new RoomStore();
