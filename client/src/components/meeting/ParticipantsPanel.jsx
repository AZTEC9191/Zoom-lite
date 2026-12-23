import React, { useState } from 'react';
import {
  Search,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Hand,
  Crown,
  UserX,
  VolumeX,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';

export function ParticipantsPanel({
  participants,
  localSocketId,
  isHost,
  onMuteParticipant,
  onLowerHand,
  onKickParticipant,
  onTransferHost,
  onMuteAll,
}) {
  const [query, setQuery] = useState('');

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="p-3 border-b border-[#EEF1F5]">
        <div className="relative">
          <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a participant"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F4F6FA] border border-transparent focus:border-[#0B5CFF] focus:bg-white text-sm text-[#1D2433] focus:outline-none"
          />
        </div>
      </div>

      {/* Participant List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filtered.map((p) => {
          const isMe = p.socketId === localSocketId;
          return (
            <div
              key={p.socketId}
              className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F4F6FA] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={p.name} size="sm" rounded="full" />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium text-[#1D2433] truncate">
                    {p.name}{' '}
                    <span className="text-xs font-normal text-[#667085]">
                      {isMe && p.isHost
                        ? '(Host, me)'
                        : isMe
                          ? '(me)'
                          : p.isHost
                            ? '(Host)'
                            : ''}
                    </span>
                  </p>
                  {p.isScreenSharing && (
                    <span className="text-[10.5px] text-emerald-600 font-medium">
                      Sharing screen
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Host inline moderation buttons */}
                {isHost && !isMe && (
                  <div className="hidden group-hover:flex items-center gap-0.5 mr-1">
                    {!p.isAudioMuted && (
                      <button
                        type="button"
                        onClick={() => onMuteParticipant(p.socketId)}
                        className="p-1 rounded hover:bg-blue-100 text-[#0B5CFF]"
                        title="Mute participant"
                      >
                        <VolumeX className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {p.isHandRaised && (
                      <button
                        type="button"
                        onClick={() => onLowerHand(p.socketId)}
                        className="p-1 rounded hover:bg-amber-100 text-amber-600"
                        title="Lower hand"
                      >
                        <Hand className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTransferHost(p.socketId)}
                      className="p-1 rounded hover:bg-amber-100 text-amber-600"
                      title="Make host"
                    >
                      <Crown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onKickParticipant(p.socketId)}
                      className="p-1 rounded hover:bg-red-100 text-red-600"
                      title="Remove from meeting"
                    >
                      <UserX className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {p.isHandRaised && (
                  <Hand className="w-4 h-4 text-amber-500 fill-amber-400" title="Hand raised" />
                )}
                {p.isAudioMuted ? (
                  <MicOff className="w-4 h-4 text-red-500" />
                ) : (
                  <Mic className="w-4 h-4 text-[#475467]" />
                )}
                {p.isVideoMuted ? (
                  <VideoOff className="w-4 h-4 text-red-500" />
                ) : (
                  <Video className="w-4 h-4 text-[#475467]" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Host footer action */}
      {isHost && (
        <div className="p-3 border-t border-[#EEF1F5] bg-[#FAFBFD]">
          <button
            type="button"
            onClick={onMuteAll}
            className="w-full py-2 rounded-xl border border-[#D0D5DD] bg-white hover:bg-gray-50 text-sm font-medium text-[#1D2433] transition-colors"
          >
            Mute All
          </button>
        </div>
      )}
    </div>
  );
}
