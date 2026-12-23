const roomStore = require('../store/roomStore');
const summaryStore = require('../store/summaryStore');

/**
 * Handles room lifecycle, participant media status, reactions,
 * raise-hand toggles, and host moderation actions.
 */
function registerRoomHandlers(io, socket) {
  socket.on('join-room', (payload = {}, callback) => {
    try {
      const {
        meetingId,
        passcode = '',
        name = 'Guest',
        email = '',
        title,
        isHostRequest = false,
        isAudioMuted = false,
        isVideoMuted = false,
      } = payload;

      const existingRoom = roomStore.getRoom(meetingId);
      if (
        existingRoom &&
        existingRoom.passcode &&
        !isHostRequest &&
        existingRoom.passcode.toLowerCase() !== String(passcode).trim().toLowerCase()
      ) {
        const errResponse = {
          ok: false,
          error: 'Incorrect meeting passcode.',
          requiresPasscode: true,
        };
        if (typeof callback === 'function') callback(errResponse);
        return;
      }

      // Leave previous room if socket was still attached
      const prev = roomStore.getRoomBySocket(socket.id);
      if (prev) {
        socket.leave(prev.id);
        const removed = roomStore.removeParticipant(socket.id);
        if (removed) {
          socket.to(prev.id).emit('user-left', {
            socketId: socket.id,
            name: removed.participant.name,
            newHostSocketId: removed.newHostSocketId,
          });
          io.to(prev.id).emit('participants-updated', {
            participants: roomStore.serializeParticipants(removed.room),
            hostSocketId: removed.room.hostSocketId,
            screenSharerId: removed.room.screenSharerId,
          });
        }
      }

      const { room, participant } = roomStore.addParticipant(meetingId, socket.id, {
        name,
        email,
        isHostRequest,
        isAudioMuted,
        isVideoMuted,
      });

      if (title && title.trim() && isHostRequest) {
        room.title = title.trim();
      }

      socket.join(room.id);

      const sysMsg = roomStore.addMessage(room, {
        senderSocketId: 'system',
        senderName: 'System',
        text: `${participant.name} joined the meeting.`,
      });

      // Notify existing peers so they can create deterministic WebRTC offers to newcomer
      socket.to(room.id).emit('user-joined', {
        participant,
        participants: roomStore.serializeParticipants(room),
      });

      // Keep every participant's list immediately in sync (including host!)
      io.to(room.id).emit('participants-updated', {
        participants: roomStore.serializeParticipants(room),
        hostSocketId: room.hostSocketId,
        screenSharerId: room.screenSharerId,
      });

      if (sysMsg) {
        io.to(room.id).emit('chat-message', sysMsg);
      }

      const state = roomStore.serializeRoomState(room);
      if (typeof callback === 'function') {
        callback({ ok: true, self: participant, room: state });
      }
    } catch (error) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: 'Failed to join meeting room.' });
      }
    }
  });

  const handleLeave = (emitLeaveMessage = true) => {
    const removed = roomStore.removeParticipant(socket.id);
    if (!removed) return;

    const { room, participant, newHostSocketId } = removed;
    socket.leave(room.id);

    // Auto-archive meeting transcript/summary when the last participant leaves
    if (room.participants.size === 0) {
      summaryStore.saveFromRoom(room);
    }

    socket.to(room.id).emit('user-left', {
      socketId: socket.id,
      name: participant.name,
      newHostSocketId,
    });

    if (emitLeaveMessage) {
      const sysMsg = roomStore.addMessage(room, {
        senderSocketId: 'system',
        senderName: 'System',
        text: `${participant.name} left the meeting.`,
      });
      if (sysMsg) {
        io.to(room.id).emit('chat-message', sysMsg);
      }
    }

    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });
  };

  socket.on('leave-room', () => handleLeave(true));
  socket.on('disconnect', () => handleLeave(true));

  socket.on('update-media-state', ({ isAudioMuted, isVideoMuted } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const participant = room.participants.get(socket.id);
    if (!participant) return;

    if (typeof isAudioMuted === 'boolean') participant.isAudioMuted = isAudioMuted;
    if (typeof isVideoMuted === 'boolean') participant.isVideoMuted = isVideoMuted;

    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });
  });

  socket.on('toggle-hand', ({ raised } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const participant = room.participants.get(socket.id);
    if (!participant) return;

    participant.isHandRaised = typeof raised === 'boolean' ? raised : !participant.isHandRaised;

    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });

    if (participant.isHandRaised) {
      io.to(room.id).emit('reaction', {
        id: `${socket.id}-${Date.now()}`,
        socketId: socket.id,
        name: participant.name,
        emoji: '✋',
      });
    }
  });

  socket.on('send-reaction', ({ emoji } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || !emoji) return;
    const participant = room.participants.get(socket.id);
    if (!participant) return;

    io.to(room.id).emit('reaction', {
      id: `${socket.id}-${Date.now()}-${Math.random()}`,
      socketId: socket.id,
      name: participant.name,
      emoji: String(emoji).slice(0, 8),
    });
  });

  // Host Controls
  socket.on('host-mute-all', () => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || room.hostSocketId !== socket.id) return;

    for (const participant of room.participants.values()) {
      if (participant.socketId !== socket.id) {
        participant.isAudioMuted = true;
      }
    }

    socket.to(room.id).emit('force-mute', { by: room.participants.get(socket.id)?.name || 'Host' });
    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });

    const sysMsg = roomStore.addMessage(room, {
      senderSocketId: 'system',
      senderName: 'System',
      text: 'Host muted all participants.',
    });
    if (sysMsg) io.to(room.id).emit('chat-message', sysMsg);
  });

  socket.on('host-mute-participant', ({ targetSocketId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || room.hostSocketId !== socket.id || !targetSocketId) return;
    const target = room.participants.get(targetSocketId);
    if (!target) return;

    target.isAudioMuted = true;
    io.to(targetSocketId).emit('force-mute', {
      by: room.participants.get(socket.id)?.name || 'Host',
    });
    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });
  });

  socket.on('host-lower-hand', ({ targetSocketId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || room.hostSocketId !== socket.id || !targetSocketId) return;
    const target = room.participants.get(targetSocketId);
    if (!target) return;

    target.isHandRaised = false;
    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });
  });

  socket.on('host-transfer', ({ targetSocketId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || room.hostSocketId !== socket.id || !targetSocketId) return;
    const currentHost = room.participants.get(socket.id);
    const nextHost = room.participants.get(targetSocketId);
    if (!nextHost) return;

    if (currentHost) currentHost.isHost = false;
    nextHost.isHost = true;
    room.hostSocketId = targetSocketId;

    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });

    const sysMsg = roomStore.addMessage(room, {
      senderSocketId: 'system',
      senderName: 'System',
      text: `${nextHost.name} is now the meeting host.`,
    });
    if (sysMsg) io.to(room.id).emit('chat-message', sysMsg);
  });

  socket.on('host-kick-participant', ({ targetSocketId } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || room.hostSocketId !== socket.id || !targetSocketId) return;
    if (targetSocketId === socket.id) return;

    const target = room.participants.get(targetSocketId);
    if (!target) return;

    io.to(targetSocketId).emit('kicked', {
      reason: 'You were removed from the meeting by the host.',
    });

    const removed = roomStore.removeParticipant(targetSocketId);
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) targetSocket.leave(room.id);

    if (removed) {
      socket.to(room.id).emit('user-left', {
        socketId: targetSocketId,
        name: removed.participant.name,
        newHostSocketId: removed.newHostSocketId,
      });
      io.to(room.id).emit('participants-updated', {
        participants: roomStore.serializeParticipants(room),
        hostSocketId: room.hostSocketId,
        screenSharerId: room.screenSharerId,
      });
      const sysMsg = roomStore.addMessage(room, {
        senderSocketId: 'system',
        senderName: 'System',
        text: `${removed.participant.name} was removed by the host.`,
      });
      if (sysMsg) io.to(room.id).emit('chat-message', sysMsg);
    }
  });

  socket.on('host-end-meeting', () => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room || room.hostSocketId !== socket.id) return;

    // Persist transcript & smart summary to Summaries tab before deleting room
    summaryStore.saveFromRoom(room, { force: true });

    const roomId = room.id;
    io.to(roomId).emit('meeting-ended', {
      by: room.participants.get(socket.id)?.name || 'Host',
    });

    for (const participantSocketId of room.participants.keys()) {
      const s = io.sockets.sockets.get(participantSocketId);
      if (s) s.leave(roomId);
    }
    roomStore.deleteRoom(roomId);
  });
}

module.exports = registerRoomHandlers;
