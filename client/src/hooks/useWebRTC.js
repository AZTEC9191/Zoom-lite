import { useRef, useState, useCallback, useEffect } from 'react';
import { DEFAULT_ICE_SERVERS } from '../types/constants';
import { api } from '../services/api';

/**
 * Peer-to-peer WebRTC Mesh hook.
 * - Deterministic negotiation: existing peers create offers on `user-joined`.
 * - Buffers ICE candidates arriving before `setRemoteDescription`.
 * - Supports instant screen-sharing via `sender.replaceTrack` with safe renegotiation fallback.
 */
export function useWebRTC({ socket, streamRef, onScreenShareStopped }) {
  const [remoteStreams, setRemoteStreams] = useState({}); // socketId -> MediaStream
  const [screenStream, setScreenStream] = useState(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const peersRef = useRef(new Map()); // socketId -> RTCPeerConnection
  const pendingCandidatesRef = useRef(new Map()); // socketId -> RTCIceCandidateInit[]
  const iceServersRef = useRef(DEFAULT_ICE_SERVERS);
  const screenTrackRef = useRef(null);
  const screenStreamRef = useRef(null);

  useEffect(() => {
    api
      .getConfig()
      .then((res) => {
        if (Array.isArray(res?.iceServers) && res.iceServers.length > 0) {
          iceServersRef.current = res.iceServers;
        }
      })
      .catch(() => {});
  }, []);

  const closePeer = useCallback((socketId) => {
    const pc = peersRef.current.get(socketId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      peersRef.current.delete(socketId);
    }
    pendingCandidatesRef.current.delete(socketId);
    setRemoteStreams((prev) => {
      if (!(socketId in prev)) return prev;
      const next = { ...prev };
      delete next[socketId];
      return next;
    });
  }, []);

  const closeAllPeers = useCallback(() => {
    for (const socketId of Array.from(peersRef.current.keys())) {
      closePeer(socketId);
    }
  }, [closePeer]);

  const flushPendingCandidates = useCallback(async (socketId, pc) => {
    const queue = pendingCandidatesRef.current.get(socketId) || [];
    if (queue.length === 0) return;
    pendingCandidatesRef.current.delete(socketId);
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore stale ICE candidates
      }
    }
  }, []);

  const createPeerConnection = useCallback(
    (remoteSocketId) => {
      if (peersRef.current.has(remoteSocketId)) {
        return peersRef.current.get(remoteSocketId);
      }

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
      });

      // Attach existing local audio/video tracks (or active screen share video track)
      const localStream = streamRef.current;
      if (localStream) {
        localStream.getTracks().forEach((track) => {
          if (track.kind === 'video' && screenTrackRef.current) {
            pc.addTrack(screenTrackRef.current, screenStreamRef.current || localStream);
          } else {
            pc.addTrack(track, localStream);
          }
        });
      } else if (screenTrackRef.current && screenStreamRef.current) {
        pc.addTrack(screenTrackRef.current, screenStreamRef.current);
      }

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('webrtc-ice-candidate', {
            targetSocketId: remoteSocketId,
            candidate: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) {
          setRemoteStreams((prev) => ({
            ...prev,
            [remoteSocketId]: stream,
          }));
        } else {
          // Fallback if browser emits track without stream array
          setRemoteStreams((prev) => {
            const existing = prev[remoteSocketId] || new MediaStream();
            if (!existing.getTracks().some((t) => t.id === event.track.id)) {
              existing.addTrack(event.track);
            }
            return {
              ...prev,
              [remoteSocketId]: new MediaStream(existing.getTracks()),
            };
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          if (pc.connectionState === 'failed') {
            pc.restartIce?.();
          }
        }
      };

      peersRef.current.set(remoteSocketId, pc);
      return pc;
    },
    [socket, streamRef],
  );

  const callPeer = useCallback(
    async (remoteSocketId) => {
      if (!socket) return;
      const pc = createPeerConnection(remoteSocketId);
      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        socket.emit('webrtc-offer', {
          targetSocketId: remoteSocketId,
          offer,
        });
      } catch (err) {
        console.warn('Failed to create WebRTC offer:', err);
      }
    },
    [createPeerConnection, socket],
  );

  const replaceTrackAcrossPeers = useCallback(
    async (kind, newTrack, owningStream) => {
      for (const [remoteSocketId, pc] of peersRef.current.entries()) {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === kind);
        if (sender) {
          try {
            await sender.replaceTrack(newTrack);
          } catch (err) {
            console.warn(`replaceTrack(${kind}) failed:`, err);
          }
        } else if (newTrack && owningStream) {
          try {
            pc.addTrack(newTrack, owningStream);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket?.emit('webrtc-offer', {
              targetSocketId: remoteSocketId,
              offer,
            });
          } catch (err) {
            console.warn(`addTrack+renegotiate(${kind}) failed:`, err);
          }
        }
      }
    },
    [socket],
  );

  const stopScreenShare = useCallback(async () => {
    const activeScreenTrack = screenTrackRef.current;
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
    }
    screenTrackRef.current = null;
    screenStreamRef.current = null;
    setScreenStream(null);
    setIsScreenSharing(false);

    // Restore camera track (or null if user had no camera)
    const camTrack = streamRef.current?.getVideoTracks?.()[0] || null;
    await replaceTrackAcrossPeers('video', camTrack, streamRef.current);

    if (socket && activeScreenTrack) {
      socket.emit('screen-share-changed', { isScreenSharing: false });
    }
    onScreenShareStopped?.();
  }, [onScreenShareStopped, replaceTrackAcrossPeers, socket, streamRef]);

  const startScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      throw new Error('Screen sharing is not supported in this browser or requires HTTPS.');
    }

    const displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'always' },
      audio: false,
    });
    const screenTrack = displayStream.getVideoTracks()[0];
    if (!screenTrack) {
      displayStream.getTracks().forEach((t) => t.stop());
      return false;
    }

    screenStreamRef.current = displayStream;
    screenTrackRef.current = screenTrack;
    setScreenStream(displayStream);
    setIsScreenSharing(true);

    await replaceTrackAcrossPeers('video', screenTrack, displayStream);
    socket?.emit('screen-share-changed', { isScreenSharing: true });

    // Handle user clicking browser's native "Stop sharing" banner
    screenTrack.onended = () => {
      stopScreenShare();
    };

    return true;
  }, [replaceTrackAcrossPeers, socket, stopScreenShare]);

  // Register signaling socket listeners
  useEffect(() => {
    if (!socket) return undefined;

    const handleUserJoined = ({ participant }) => {
      if (!participant?.socketId || participant.socketId === socket.id) return;
      callPeer(participant.socketId);
    };

    const handleOffer = async ({ fromSocketId, offer }) => {
      const pc = createPeerConnection(fromSocketId);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingCandidates(fromSocketId, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc-answer', {
          targetSocketId: fromSocketId,
          answer,
        });
      } catch (err) {
        console.warn('Failed to handle WebRTC offer:', err);
      }
    };

    const handleAnswer = async ({ fromSocketId, answer }) => {
      const pc = peersRef.current.get(fromSocketId);
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        await flushPendingCandidates(fromSocketId, pc);
      } catch (err) {
        console.warn('Failed to handle WebRTC answer:', err);
      }
    };

    const handleIceCandidate = async ({ fromSocketId, candidate }) => {
      const pc = peersRef.current.get(fromSocketId);
      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // ignore
        }
      } else {
        const list = pendingCandidatesRef.current.get(fromSocketId) || [];
        list.push(candidate);
        pendingCandidatesRef.current.set(fromSocketId, list);
      }
    };

    const handleUserLeft = ({ socketId }) => {
      closePeer(socketId);
    };

    socket.on('user-joined', handleUserJoined);
    socket.on('webrtc-offer', handleOffer);
    socket.on('webrtc-answer', handleAnswer);
    socket.on('webrtc-ice-candidate', handleIceCandidate);
    socket.on('user-left', handleUserLeft);

    return () => {
      socket.off('user-joined', handleUserJoined);
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-ice-candidate', handleIceCandidate);
      socket.off('user-left', handleUserLeft);
    };
  }, [callPeer, closePeer, createPeerConnection, flushPendingCandidates, socket]);

  return {
    remoteStreams,
    screenStream,
    isScreenSharing,
    startScreenShare,
    stopScreenShare,
    replaceTrackAcrossPeers,
    closeAllPeers,
    closePeer,
  };
}
