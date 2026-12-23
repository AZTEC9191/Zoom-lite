import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { Modal } from '../common/Modal';

export function TestAVModal({ isOpen, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    setError('');

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera/microphone preview requires HTTPS or localhost.');
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {
        if (active) setError('Could not access camera or microphone. Check browser permissions.');
      });

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen]);

  const toggleCam = () => {
    const tracks = streamRef.current?.getVideoTracks?.() || [];
    tracks.forEach((t) => {
      t.enabled = !camOn;
    });
    setCamOn((v) => !v);
  };

  const toggleMic = () => {
    const tracks = streamRef.current?.getAudioTracks?.() || [];
    tracks.forEach((t) => {
      t.enabled = !micOn;
    });
    setMicOn((v) => !v);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Test Audio and Video" maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="relative aspect-video bg-[#1F1F24] rounded-xl overflow-hidden flex items-center justify-center">
          {error ? (
            <p className="text-sm text-gray-300 px-6 text-center">{error}</p>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover mirror-video ${camOn ? '' : 'hidden'}`}
            />
          )}
          {!error && !camOn && (
            <p className="text-sm text-gray-300">Camera Preview Off</p>
          )}
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleMic}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition ${
              micOn
                ? 'border-[#D0D5DD] hover:bg-gray-50 text-[#1D2433]'
                : 'border-red-200 bg-red-50 text-red-600'
            }`}
          >
            {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            {micOn ? 'Mic Active' : 'Mic Muted'}
          </button>
          <button
            type="button"
            onClick={toggleCam}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition ${
              camOn
                ? 'border-[#D0D5DD] hover:bg-gray-50 text-[#1D2433]'
                : 'border-red-200 bg-red-50 text-red-600'
            }`}
          >
            {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            {camOn ? 'Camera Active' : 'Camera Off'}
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-sm font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
