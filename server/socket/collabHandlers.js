const roomStore = require('../store/roomStore');
const summaryStore = require('../store/summaryStore');

/**
 * Handles in-meeting collaboration features:
 * 1. Live English Speech-to-Text Captions & Transcript (Accessibility Feature #1)
 * 2. Transcript Summary Saving/Export (Custom Feature #2)
 * 3. Public Chat, Live Polls & Q&A, Shared Session Notes
 */
function registerCollabHandlers(io, socket) {
  // Live English Closed Captions (Interim preview)
  socket.on('caption-interim', ({ text } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const speaker = room.participants.get(socket.id);
    if (!speaker) return;
    const cleanText = String(text || '').trim().slice(0, 400);
    if (!cleanText) return;

    io.to(room.id).emit('caption-interim', {
      speakerSocketId: socket.id,
      speakerName: speaker.name,
      text: cleanText,
      timestamp: Date.now(),
    });
  });

  // Finalized English Caption -> stored in room transcript & broadcast to all
  socket.on('caption-final', ({ text, timestamp } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const speaker = room.participants.get(socket.id);
    if (!speaker) return;

    const entry = roomStore.addTranscriptEntry(room, {
      speakerSocketId: socket.id,
      speakerName: speaker.name,
      text,
      timestamp,
    });
    if (entry) {
      io.to(room.id).emit('caption-final', entry);
    }
  });

  // Manual save to Summaries tab right from inside the meeting
  socket.on('save-summary-now', (_payload, callback) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) {
      if (typeof callback === 'function') callback({ ok: false, error: 'Room not found.' });
      return;
    }
    const saved = summaryStore.saveFromRoom(room, { force: true });
    if (typeof callback === 'function') {
      callback({ ok: Boolean(saved), summary: saved });
    }
  });

  // Chat
  socket.on('chat-message', ({ text } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const sender = room.participants.get(socket.id);
    if (!sender) return;

    const message = roomStore.addMessage(room, {
      senderSocketId: socket.id,
      senderName: sender.name,
      text,
    });

    if (message) {
      io.to(room.id).emit('chat-message', message);
    }
  });

  // Polls (SCD Custom Feature #1)
  socket.on('poll-create', ({ question, options } = {}, callback) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const creator = room.participants.get(socket.id);
    if (!creator) return;

    const poll = roomStore.createPoll(room, {
      question,
      options,
      createdBy: creator.name,
      createdBySocketId: socket.id,
    });

    if (!poll) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: 'Provide a question and at least 2 options.' });
      }
      return;
    }

    io.to(room.id).emit('polls-updated', { polls: room.polls });
    if (typeof callback === 'function') callback({ ok: true, poll });
  });

  socket.on('poll-vote', ({ pollId, optionId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const updated = roomStore.votePoll(room, {
      pollId,
      optionId,
      voterId: socket.id,
    });
    if (updated) {
      io.to(room.id).emit('polls-updated', { polls: room.polls });
    }
  });

  socket.on('poll-toggle', ({ pollId, isOpen } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const poll = room.polls.find((p) => p.id === pollId);
    if (!poll) return;
    if (poll.createdBySocketId !== socket.id && room.hostSocketId !== socket.id) return;

    roomStore.togglePollStatus(room, { pollId, isOpen });
    io.to(room.id).emit('polls-updated', { polls: room.polls });
  });

  socket.on('poll-delete', ({ pollId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const poll = room.polls.find((p) => p.id === pollId);
    if (!poll) return;
    if (poll.createdBySocketId !== socket.id && room.hostSocketId !== socket.id) return;

    roomStore.deletePoll(room, pollId);
    io.to(room.id).emit('polls-updated', { polls: room.polls });
  });

  // Live Q&A (SCD Custom Feature #1)
  socket.on('qa-ask', ({ text } = {}, callback) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const author = room.participants.get(socket.id);
    if (!author) return;

    const q = roomStore.addQuestion(room, {
      text,
      authorName: author.name,
      authorSocketId: socket.id,
    });

    if (!q) {
      if (typeof callback === 'function') callback({ ok: false, error: 'Question cannot be empty.' });
      return;
    }

    io.to(room.id).emit('questions-updated', { questions: room.questions });
    if (typeof callback === 'function') callback({ ok: true, question: q });
  });

  socket.on('qa-upvote', ({ questionId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    if (roomStore.upvoteQuestion(room, { questionId, voterId: socket.id })) {
      io.to(room.id).emit('questions-updated', { questions: room.questions });
    }
  });

  socket.on('qa-answer', ({ questionId, isAnswered } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    if (roomStore.hostSocketId !== socket.id) return;

    if (roomStore.markQuestionAnswered(room, { questionId, isAnswered })) {
      io.to(room.id).emit('questions-updated', { questions: room.questions });
    }
  });

  // Shared Session Notes (SCD Custom Feature #2)
  socket.on('notes-update', ({ content } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const author = room.participants.get(socket.id);
    if (!author) return;

    const notes = roomStore.updateNotes(room, {
      content,
      updatedBy: author.name,
    });

    socket.to(room.id).emit('notes-updated', notes);
  });
}

module.exports = registerCollabHandlers;
