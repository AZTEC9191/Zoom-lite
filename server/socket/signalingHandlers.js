const roomStore = require('../store/roomStore');

/**
 * Pure WebRTC mesh signaling relay + screen share state broadcast.
 */
function registerSignalingHandlers(io, socket) {
  socket.on('webrtc-offer', ({ targetSocketId, offer } = {}) => {
    if (!targetSocketId || !offer) return;
    io.to(targetSocketId).emit('webrtc-offer', {
      fromSocketId: socket.id,
      offer,
    });
  });

  socket.on('webrtc-answer', ({ targetSocketId, answer } = {}) => {
    if (!targetSocketId || !answer) return;
    io.to(targetSocketId).emit('webrtc-answer', {
      fromSocketId: socket.id,
      answer,
    });
  });

  socket.on('webrtc-ice-candidate', ({ targetSocketId, candidate } = {}) => {
    if (!targetSocketId || !candidate) return;
    io.to(targetSocketId).emit('webrtc-ice-candidate', {
      fromSocketId: socket.id,
      candidate,
    });
  });

  socket.on('screen-share-changed', ({ isScreenSharing } = {}) => {
    const room = roomStore.getRoomBySocket(socket.id);
    if (!room) return;
    const participant = room.participants.get(socket.id);
    if (!participant) return;

    if (isScreenSharing) {
      // Clear previous sharer flag if someone else was sharing
      if (room.screenSharerId && room.screenSharerId !== socket.id) {
        const prevSharer = room.participants.get(room.screenSharerId);
        if (prevSharer) prevSharer.isScreenSharing = false;
      }
      participant.isScreenSharing = true;
      room.screenSharerId = socket.id;
    } else {
      participant.isScreenSharing = false;
      if (room.screenSharerId === socket.id) {
        room.screenSharerId = null;
      }
    }

    io.to(room.id).emit('participants-updated', {
      participants: roomStore.serializeParticipants(room),
      hostSocketId: room.hostSocketId,
      screenSharerId: room.screenSharerId,
    });
  });
}

module.exports = registerSignalingHandlers;
