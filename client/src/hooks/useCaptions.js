import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Real-time English Speech-to-Text hook using the browser's Web Speech API.
 * Strictly configured for English (`en-US`) so deaf / hard-of-hearing participants
 * can read everything spoken in real time across devices via Socket.io.
 */
export function useCaptions({ socket, isAudioMuted, userName, active }) {
  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionCtor);
  const [captionsEnabled, setCaptionsEnabled] = useState(true); // Show CC overlay (ON for accessibility)
  const [micTranscribeEnabled, setMicTranscribeEnabled] = useState(true); // Broadcast own English speech
  const [isListening, setIsListening] = useState(false);
  const [captionError, setCaptionError] = useState('');

  const recognitionRef = useRef(null);
  const shouldListenRef = useRef(false);
  const lastInterimEmitRef = useRef(0);
  const restartTimerRef = useRef(null);

  const stopRecognition = useCallback(() => {
    shouldListenRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (!active || !isSupported || !socket || !micTranscribeEnabled || isAudioMuted) {
      stopRecognition();
      return undefined;
    }

    shouldListenRef.current = true;
    setCaptionError('');

    const startInstance = () => {
      if (!shouldListenRef.current) return;
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = 'en-US'; // English only
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
          setCaptionError('');
        };

        recognition.onresult = (event) => {
          let interimText = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            const transcript = result[0]?.transcript?.trim();
            if (!transcript) continue;

            if (result.isFinal) {
              socket.emit('caption-final', {
                text: transcript,
                timestamp: Date.now(),
                speakerName: userName,
              });
            } else {
              interimText += (interimText ? ' ' : '') + transcript;
            }
          }

          if (interimText) {
            const now = Date.now();
            if (now - lastInterimEmitRef.current > 160) {
              lastInterimEmitRef.current = now;
              socket.emit('caption-interim', { text: interimText });
            }
          }
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setCaptionError('Microphone permission blocked for English speech captions.');
            shouldListenRef.current = false;
            setIsListening(false);
          } else if (event.error === 'network') {
            setCaptionError('Speech recognition network temporarily unavailable.');
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          if (shouldListenRef.current) {
            restartTimerRef.current = setTimeout(() => {
              startInstance();
            }, 300);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setIsListening(false);
      }
    };

    startInstance();

    return () => {
      stopRecognition();
    };
  }, [active, isAudioMuted, isSupported, micTranscribeEnabled, socket, SpeechRecognitionCtor, stopRecognition, userName]);

  const toggleCaptions = useCallback(() => {
    setCaptionsEnabled((prev) => !prev);
  }, []);

  const toggleMicTranscribe = useCallback(() => {
    setMicTranscribeEnabled((prev) => !prev);
  }, []);

  return {
    isSupported,
    isListening,
    captionsEnabled,
    micTranscribeEnabled,
    captionError,
    toggleCaptions,
    toggleMicTranscribe,
  };
}
