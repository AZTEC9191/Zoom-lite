import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Manages local camera/microphone media streams, device switching,
 * mute toggles, and graceful fallback when permissions/hardware are unavailable.
 */
export function useMediaDevices() {
  const [localStream, setLocalStream] = useState(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [mediaError, setMediaError] = useState(null);
  const [devices, setDevices] = useState({ audioInputs: [], videoInputs: [] });
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const rafRef = useRef(null);

  const enumerateDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = list.filter((d) => d.kind === 'audioinput');
      const videoInputs = list.filter((d) => d.kind === 'videoinput');
      setDevices({ audioInputs, videoInputs });
      if (!selectedAudioId && audioInputs[0]) setSelectedAudioId(audioInputs[0].deviceId);
      if (!selectedVideoId && videoInputs[0]) setSelectedVideoId(videoInputs[0].deviceId);
    } catch {
      // ignore enumeration errors
    }
  }, [selectedAudioId, selectedVideoId]);

  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const startAudioMonitor = useCallback(
    (stream) => {
      stopAudioMonitor();
      const audioTrack = stream?.getAudioTracks?.()[0];
      if (!audioTrack || !window.AudioContext) return;
      try {
        const ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(new MediaStream([audioTrack]));
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        audioContextRef.current = ctx;

        const tick = () => {
          if (!audioTrack.enabled || audioTrack.readyState !== 'live') {
            setIsSpeaking(false);
          } else {
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((sum, val) => sum + val, 0) / data.length;
            setIsSpeaking(avg > 22);
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // ignore audio monitor failure
      }
    },
    [stopAudioMonitor],
  );

  const stopLocalMedia = useCallback(() => {
    stopAudioMonitor();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setLocalStream(null);
  }, [stopAudioMonitor]);

  const startLocalMedia = useCallback(
    async ({ audioEnabled = true, videoEnabled = true, audioDeviceId, videoDeviceId } = {}) => {
      setMediaError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError('Camera/microphone API requires HTTPS or localhost.');
        setIsAudioMuted(true);
        setIsVideoMuted(true);
        return null;
      }

      const audioConstraints = audioDeviceId
        ? { deviceId: { exact: audioDeviceId }, echoCancellation: true, noiseSuppression: true }
        : { echoCancellation: true, noiseSuppression: true };
      const videoConstraints = videoDeviceId
        ? { deviceId: { exact: videoDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' };

      let acquired = null;
      try {
        acquired = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraints,
          video: videoConstraints,
        });
      } catch {
        // Fallback: try audio-only if camera busy/unavailable
        try {
          acquired = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
            video: false,
          });
          setMediaError('No camera detected — joined with audio only.');
        } catch {
          try {
            acquired = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: videoConstraints,
            });
            setMediaError('No microphone detected — joined with video only.');
          } catch {
            setMediaError('Camera/mic unavailable or permission denied. You can still view, chat & share screen.');
            setIsAudioMuted(true);
            setIsVideoMuted(true);
            return null;
          }
        }
      }

      // Stop previous tracks before replacing
      stopLocalMedia();

      const audioTracks = acquired.getAudioTracks();
      const videoTracks = acquired.getVideoTracks();

      audioTracks.forEach((t) => {
        t.enabled = audioEnabled;
      });
      videoTracks.forEach((t) => {
        t.enabled = videoEnabled;
      });

      streamRef.current = acquired;
      setLocalStream(acquired);
      setIsAudioMuted(audioTracks.length === 0 ? true : !audioEnabled);
      setIsVideoMuted(videoTracks.length === 0 ? true : !videoEnabled);

      if (audioTracks.length > 0) {
        startAudioMonitor(acquired);
      }

      await enumerateDevices();
      return acquired;
    },
    [enumerateDevices, startAudioMonitor, stopLocalMedia],
  );

  const toggleAudio = useCallback(
    (forceMuted) => {
      const stream = streamRef.current;
      const audioTracks = stream ? stream.getAudioTracks() : [];
      if (audioTracks.length === 0) {
        setIsAudioMuted(true);
        return true;
      }
      const nextMuted = typeof forceMuted === 'boolean' ? forceMuted : !isAudioMuted;
      audioTracks.forEach((t) => {
        t.enabled = !nextMuted;
      });
      setIsAudioMuted(nextMuted);
      return nextMuted;
    },
    [isAudioMuted],
  );

  const toggleVideo = useCallback(
    (forceMuted) => {
      const stream = streamRef.current;
      const videoTracks = stream ? stream.getVideoTracks() : [];
      if (videoTracks.length === 0) {
        setIsVideoMuted(true);
        return true;
      }
      const nextMuted = typeof forceMuted === 'boolean' ? forceMuted : !isVideoMuted;
      videoTracks.forEach((t) => {
        t.enabled = !nextMuted;
      });
      setIsVideoMuted(nextMuted);
      return nextMuted;
    },
    [isVideoMuted],
  );

  const switchAudioDevice = useCallback(
    async (deviceId) => {
      setSelectedAudioId(deviceId);
      if (!navigator.mediaDevices?.getUserMedia || !streamRef.current) return null;
      const newStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true },
      });
      const newTrack = newStream.getAudioTracks()[0];
      if (!newTrack) return null;
      newTrack.enabled = !isAudioMuted;

      streamRef.current.getAudioTracks().forEach((t) => {
        streamRef.current.removeTrack(t);
        t.stop();
      });
      streamRef.current.addTrack(newTrack);
      setLocalStream(new MediaStream(streamRef.current.getTracks()));
      startAudioMonitor(streamRef.current);
      return newTrack;
    },
    [isAudioMuted, startAudioMonitor],
  );

  const switchVideoDevice = useCallback(
    async (deviceId) => {
      setSelectedVideoId(deviceId);
      if (!navigator.mediaDevices?.getUserMedia || !streamRef.current) return null;
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) return null;
      newTrack.enabled = !isVideoMuted;

      streamRef.current.getVideoTracks().forEach((t) => {
        streamRef.current.removeTrack(t);
        t.stop();
      });
      streamRef.current.addTrack(newTrack);
      setLocalStream(new MediaStream(streamRef.current.getTracks()));
      return newTrack;
    },
    [isVideoMuted],
  );

  useEffect(() => {
    return () => {
      stopLocalMedia();
    };
  }, [stopLocalMedia]);

  return {
    localStream,
    streamRef,
    isAudioMuted,
    isVideoMuted,
    isSpeaking,
    mediaError,
    devices,
    selectedAudioId,
    selectedVideoId,
    startLocalMedia,
    stopLocalMedia,
    toggleAudio,
    toggleVideo,
    switchAudioDevice,
    switchVideoDevice,
    enumerateDevices,
  };
}
