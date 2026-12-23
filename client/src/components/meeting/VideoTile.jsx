import React, { useEffect, useRef } from 'react';
import { MicOff, Hand, MonitorUp, Crown } from 'lucide-react';
import { Avatar } from '../common/Avatar';

export function VideoTile({
  participant,
  stream,
  isLocal = false,
  isScreenShare = false,
  isSpeaking = false,
  isCompact = false,
  reactions = [],
  onClick,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const hasLiveVideoTrack = Boolean(
    stream &&
      stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled),
  );

  // When someone is screen sharing, always show video track if stream has a video track
  const showVideo = isScreenShare
    ? Boolean(stream && stream.getVideoTracks().length > 0)
    : !participant.isVideoMuted && hasLiveVideoTrack;

  return (
    <div
      onClick={onClick}
      className={`relative w-full h-full rounded-xl overflow-hidden bg-[#242429] border transition-all flex items-center justify-center group ${
        isSpeaking && !participant.isAudioMuted
          ? 'speaking-ring border-[#23D959]'
          : isScreenShare
            ? 'border-[#0B5CFF]/70'
            : 'border-white/5 hover:border-white/20'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      {/* Video stream */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={`w-full h-full ${isScreenShare ? 'object-contain bg-black' : 'object-cover'} ${
          isLocal && !isScreenShare ? 'mirror-video' : ''
        } ${showVideo ? 'block' : 'hidden'}`}
      />

      {/* Fallback avatar when camera is off */}
      {!showVideo && (
        <div className="flex flex-col items-center justify-center gap-2.5 p-4">
          <Avatar
            name={participant.name}
            size={isCompact ? 'md' : 'xl'}
            rounded="full"
            className="shadow-lg ring-4 ring-white/5"
          />
          {!isCompact && (
            <span className="text-sm font-medium text-gray-300 truncate max-w-[180px]">
              {participant.name}
            </span>
          )}
        </div>
      )}

      {/* Top-left indicators: Hand Raised & Screen Share */}
      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
        {participant.isHandRaised && (
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-400 text-[#1D2433] text-xs font-semibold shadow-md">
            <Hand className="w-3.5 h-3.5 fill-current" />
            {!isCompact && <span>Raised Hand</span>}
          </div>
        )}
        {isScreenShare && (
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#23D959] text-[#0D2114] text-xs font-semibold shadow-md">
            <MonitorUp className="w-3.5 h-3.5" />
            {!isCompact && <span>{isLocal ? 'You are sharing' : 'Screen Share'}</span>}
          </div>
        )}
      </div>

      {/* Floating Reactions overlay */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20 flex items-end justify-center pb-10">
        {reactions.map((r) => (
          <span
            key={r.id}
            className="absolute text-4xl drop-shadow-lg animate-reaction"
          >
            {r.emoji}
          </span>
        ))}
      </div>

      {/* Bottom-left Name Pill matching Zoom Web Client */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none z-10">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-sm text-white text-[12px] font-medium max-w-[90%]">
          {participant.isAudioMuted && (
            <MicOff className="w-3.5 h-3.5 text-[#FF4D4F] shrink-0" />
          )}
          <span className="truncate">
            {participant.name}
            {isLocal ? ' (You)' : ''}
          </span>
          {participant.isHost && (
            <Crown className="w-3 h-3 text-amber-400 shrink-0" title="Host" />
          )}
        </div>
      </div>
    </div>
  );
}
