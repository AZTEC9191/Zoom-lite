import { io } from 'socket.io-client';
import { SERVER_URL } from '../types/constants';

let socketInstance = null;

/**
 * Returns a singleton Socket.io client configured for both dev proxy
 * and single-origin or split-origin production deployments.
 */
export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SERVER_URL || undefined, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
