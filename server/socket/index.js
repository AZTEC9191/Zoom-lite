const { Server } = require('socket.io');
const { CORS_ORIGINS } = require('../config');
const registerRoomHandlers = require('./roomHandlers');
const registerSignalingHandlers = require('./signalingHandlers');
const registerCollabHandlers = require('./collabHandlers');

function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: CORS_ORIGINS,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    registerRoomHandlers(io, socket);
    registerSignalingHandlers(io, socket);
    registerCollabHandlers(io, socket);
  });

  return io;
}

module.exports = attachSocketServer;
