import React from 'react';
import { VideoTile } from './VideoTile';

function getGridClass(count) {
  if (count <= 1) return 'grid-cols-1 max-w-4xl mx-auto';
  if (count === 2) return 'grid-cols-1 md:grid-cols-2';
  if (count <= 4) return 'grid-cols-2 grid-rows-2';
  if (count <= 6) return 'grid-cols-2 lg:grid-cols-3 grid-rows-2';
  return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
}

export function VideoGrid({
  participants,
  localSocketId,
  localStream,
  remoteStreams,
  screenStream,
  isScreenSharing,
  screenSharerId,
  isLocalSpeaking,
  viewMode,
  pinnedSocketId,
  onPinParticipant,
  reactions,
}) {
  const getStreamFor = (p) => {
    if (p.socketId === localSocketId) {
      return isScreenSharing && screenStream ? screenStream : localStream;
    }
    return remoteStreams[p.socketId] || null;
  };

  const getReactionsFor = (socketId) =>
    reactions.filter((r) => r.socketId === socketId);

  const hasActiveScreenShare = Boolean(screenSharerId || isScreenSharing);
  const effectiveMode = hasActiveScreenShare ? 'speaker' : viewMode;

  if (effectiveMode === 'speaker' && participants.length > 0) {
    const stageParticipant =
      participants.find((p) => p.socketId === screenSharerId) ||
      (isScreenSharing ? participants.find((p) => p.socketId === localSocketId) : null) ||
      participants.find((p) => p.socketId === pinnedSocketId) ||
      participants.find((p) => p.socketId !== localSocketId) ||
      participants[0];

    const others = participants.filter((p) => p.socketId !== stageParticipant.socketId);

    return (
      <div className="flex-1 flex flex-col gap-3 p-3 overflow-hidden min-h-0">
        {/* Thumbnail strip at top when multiple participants */}
        {others.length > 0 && (
          <div className="flex gap-2.5 h-[112px] overflow-x-auto pb-1 shrink-0 justify-center">
            {others.map((p) => (
              <div key={p.socketId} className="w-[180px] h-full shrink-0">
                <VideoTile
                  participant={p}
                  stream={getStreamFor(p)}
                  isLocal={p.socketId === localSocketId}
                  isScreenShare={p.socketId === screenSharerId}
                  isSpeaking={p.socketId === localSocketId && isLocalSpeaking}
                  isCompact
                  reactions={getReactionsFor(p.socketId)}
                  onClick={() => onPinParticipant(p.socketId)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Primary Speaker / Screen Share Stage */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          <div className="w-full h-full max-w-6xl">
            <VideoTile
              participant={stageParticipant}
              stream={getStreamFor(stageParticipant)}
              isLocal={stageParticipant.socketId === localSocketId}
              isScreenShare={
                stageParticipant.socketId === screenSharerId ||
                (isScreenSharing && stageParticipant.socketId === localSocketId)
              }
              isSpeaking={stageParticipant.socketId === localSocketId && isLocalSpeaking}
              reactions={getReactionsFor(stageParticipant.socketId)}
            />
          </div>
        </div>
      </div>
    );
  }

  // Gallery View
  return (
    <div className="flex-1 p-3 sm:p-4 overflow-hidden min-h-0 flex items-center justify-center">
      <div
        className={`w-full h-full grid gap-3 auto-rows-fr ${getGridClass(participants.length)}`}
      >
        {participants.map((p) => (
          <VideoTile
            key={p.socketId}
            participant={p}
            stream={getStreamFor(p)}
            isLocal={p.socketId === localSocketId}
            isScreenShare={
              p.socketId === screenSharerId ||
              (isScreenSharing && p.socketId === localSocketId)
            }
            isSpeaking={p.socketId === localSocketId && isLocalSpeaking}
            reactions={getReactionsFor(p.socketId)}
            onClick={() => onPinParticipant(p.socketId)}
          />
        ))}
      </div>
    </div>
  );
}
