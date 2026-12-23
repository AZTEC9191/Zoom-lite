import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Users,
  MessageSquare,
  Smile,
  Hand,
  MonitorUp,
  BarChart3,
  NotebookPen,
  Subtitles,
  Shield,
  ChevronUp,
  VolumeX,
  PhoneOff,
} from 'lucide-react';
import { REACTION_EMOJIS, SIDEBAR_TABS } from '../../types/constants';

export function ControlToolbar({
  isAudioMuted,
  isVideoMuted,
  isScreenSharing,
  isHandRaised,
  isHost,
  captionsEnabled,
  isListening,
  transcriptCount,
  participantCount,
  unreadChatCount,
  pollBadgeCount,
  activeTab,
  devices,
  selectedAudioId,
  selectedVideoId,
  onToggleAudio,
  onToggleVideo,
  onSelectAudioDevice,
  onSelectVideoDevice,
  onToggleTab,
  onToggleScreenShare,
  onToggleHand,
  onSendReaction,
  onMuteAll,
  onLeave,
  onEndMeetingForAll,
}) {
  const [openMenu, setOpenMenu] = useState(null); // 'audio' | 'video' | 'react' | 'host' | 'leave'
  const toolbarRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleMenu = (name) => setOpenMenu((prev) => (prev === name ? null : name));

  const btnBase =
    'relative flex flex-col items-center justify-center gap-1 min-w-[58px] sm:min-w-[66px] h-[52px] px-2 rounded-xl text-[11px] font-medium transition-colors select-none';

  return (
    <footer
      ref={toolbarRef}
      className="h-[68px] px-2 sm:px-4 bg-[#161618] border-t border-white/10 flex items-center justify-between gap-2 text-gray-200 shrink-0 z-30"
    >
      {/* Left: Audio & Video Controls */}
      <div className="flex items-center gap-1">
        {/* Audio */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={onToggleAudio}
            className={`${btnBase} hover:bg-white/10`}
          >
            {isAudioMuted ? (
              <MicOff className="w-5 h-5 text-[#FF4D4F]" />
            ) : (
              <Mic className="w-5 h-5 text-white" />
            )}
            <span className={isAudioMuted ? 'text-red-400' : 'text-gray-200'}>
              {isAudioMuted ? 'Unmute' : 'Mute'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => toggleMenu('audio')}
            className="h-9 px-0.5 -ml-1 rounded-md hover:bg-white/10 text-gray-400"
            aria-label="Select microphone"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>

          {openMenu === 'audio' && (
            <div className="absolute bottom-[calc(100%+10px)] left-0 w-64 bg-[#242429] border border-white/15 rounded-xl shadow-popover p-2 text-xs z-50">
              <p className="px-2 py-1 text-gray-400 font-semibold uppercase tracking-wide text-[10px]">
                Select a Microphone
              </p>
              {devices.audioInputs.length === 0 ? (
                <p className="px-2 py-2 text-gray-400">Default microphone</p>
              ) : (
                devices.audioInputs.map((d) => (
                  <button
                    key={d.deviceId}
                    type="button"
                    onClick={() => {
                      onSelectAudioDevice(d.deviceId);
                      setOpenMenu(null);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg truncate transition-colors ${
                      selectedAudioId === d.deviceId
                        ? 'bg-[#0B5CFF] text-white'
                        : 'text-gray-200 hover:bg-white/10'
                    }`}
                  >
                    {d.label || `Microphone ${d.deviceId.slice(0, 5)}`}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Video */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={onToggleVideo}
            className={`${btnBase} hover:bg-white/10`}
          >
            {isVideoMuted ? (
              <VideoOff className="w-5 h-5 text-[#FF4D4F]" />
            ) : (
              <Video className="w-5 h-5 text-white" />
            )}
            <span className={isVideoMuted ? 'text-red-400' : 'text-gray-200'}>
              {isVideoMuted ? 'Start Video' : 'Stop Video'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => toggleMenu('video')}
            className="h-9 px-0.5 -ml-1 rounded-md hover:bg-white/10 text-gray-400"
            aria-label="Select camera"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>

          {openMenu === 'video' && (
            <div className="absolute bottom-[calc(100%+10px)] left-0 w-64 bg-[#242429] border border-white/15 rounded-xl shadow-popover p-2 text-xs z-50">
              <p className="px-2 py-1 text-gray-400 font-semibold uppercase tracking-wide text-[10px]">
                Select a Camera
              </p>
              {devices.videoInputs.length === 0 ? (
                <p className="px-2 py-2 text-gray-400">Default camera</p>
              ) : (
                devices.videoInputs.map((d) => (
                  <button
                    key={d.deviceId}
                    type="button"
                    onClick={() => {
                      onSelectVideoDevice(d.deviceId);
                      setOpenMenu(null);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg truncate transition-colors ${
                      selectedVideoId === d.deviceId
                        ? 'bg-[#0B5CFF] text-white'
                        : 'text-gray-200 hover:bg-white/10'
                    }`}
                  >
                    {d.label || `Camera ${d.deviceId.slice(0, 5)}`}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center: Main Collaboration Toolbar */}
      <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onToggleTab(SIDEBAR_TABS.PARTICIPANTS)}
          className={`${btnBase} ${
            activeTab === SIDEBAR_TABS.PARTICIPANTS
              ? 'bg-white/15 text-white'
              : 'hover:bg-white/10'
          }`}
        >
          <span className="relative">
            <Users className="w-5 h-5" />
            <span className="absolute -top-1.5 -right-3 text-[10px] font-bold text-gray-300">
              {participantCount}
            </span>
          </span>
          <span className="hidden sm:inline">Participants</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleTab(SIDEBAR_TABS.CHAT)}
          className={`${btnBase} ${
            activeTab === SIDEBAR_TABS.CHAT
              ? 'bg-white/15 text-white'
              : 'hover:bg-white/10'
          }`}
        >
          <span className="relative">
            <MessageSquare className="w-5 h-5" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F26D21] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </span>
          <span className="hidden sm:inline">Chat</span>
        </button>

        {/* Reactions + Raise Hand */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('react')}
            className={`${btnBase} ${
              isHandRaised ? 'bg-amber-500/20 text-amber-300' : 'hover:bg-white/10'
            }`}
          >
            {isHandRaised ? <Hand className="w-5 h-5 text-amber-400" /> : <Smile className="w-5 h-5" />}
            <span className="hidden sm:inline">React</span>
          </button>

          {openMenu === 'react' && (
            <div className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 bg-[#242429] border border-white/15 rounded-2xl shadow-popover p-2.5 z-50 w-[236px]">
              <div className="grid grid-cols-6 gap-1 mb-2">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onSendReaction(emoji);
                      setOpenMenu(null);
                    }}
                    className="h-9 rounded-lg hover:bg-white/10 text-xl flex items-center justify-center transition-transform hover:scale-110"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleHand();
                  setOpenMenu(null);
                }}
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  isHandRaised
                    ? 'bg-amber-400 text-[#1D2433]'
                    : 'bg-white/10 hover:bg-white/15 text-white'
                }`}
              >
                <Hand className="w-4 h-4" />
                {isHandRaised ? 'Lower Hand' : 'Raise Hand'}
              </button>
            </div>
          )}
        </div>

        {/* Share Screen (Green Highlight like Zoom) */}
        <button
          type="button"
          onClick={onToggleScreenShare}
          className={`${btnBase} ${
            isScreenSharing
              ? 'bg-[#23D959]/20 text-[#23D959]'
              : 'hover:bg-white/10 text-[#23D959]'
          }`}
        >
          <MonitorUp className="w-5 h-5" />
          <span className="hidden sm:inline text-white">
            {isScreenSharing ? 'Stop Share' : 'Share'}
          </span>
        </button>

        {/* Accessibility Feature #1: Live English Closed Captions / Transcript */}
        <button
          type="button"
          onClick={() => onToggleTab(SIDEBAR_TABS.TRANSCRIPT)}
          className={`${btnBase} ${
            activeTab === SIDEBAR_TABS.TRANSCRIPT
              ? 'bg-white/15 text-white'
              : 'hover:bg-white/10'
          }`}
          title="Live English Speech-to-Text Captions & Transcript"
        >
          <span className="relative">
            <Subtitles
              className={`w-5 h-5 ${
                captionsEnabled && isListening ? 'text-[#23D959]' : 'text-white'
              }`}
            />
            {transcriptCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-emerald-500 text-[#0D2114] text-[10px] font-bold flex items-center justify-center">
                {transcriptCount > 99 ? '99+' : transcriptCount}
              </span>
            )}
          </span>
          <span className="hidden sm:inline">Captions</span>
        </button>

        {/* SCD Custom Feature #1: Polls & Q&A */}
        <button
          type="button"
          onClick={() => onToggleTab(SIDEBAR_TABS.POLLS)}
          className={`${btnBase} ${
            activeTab === SIDEBAR_TABS.POLLS
              ? 'bg-white/15 text-white'
              : 'hover:bg-white/10'
          }`}
        >
          <span className="relative">
            <BarChart3 className="w-5 h-5" />
            {pollBadgeCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0B5CFF] text-white text-[10px] font-bold flex items-center justify-center">
                {pollBadgeCount}
              </span>
            )}
          </span>
          <span className="hidden sm:inline">Polls/Q&A</span>
        </button>

        {/* SCD Custom Feature #2: Shared Notes */}
        <button
          type="button"
          onClick={() => onToggleTab(SIDEBAR_TABS.NOTES)}
          className={`${btnBase} ${
            activeTab === SIDEBAR_TABS.NOTES
              ? 'bg-white/15 text-white'
              : 'hover:bg-white/10'
          }`}
        >
          <NotebookPen className="w-5 h-5" />
          <span className="hidden sm:inline">Notes</span>
        </button>

        {/* Host Controls Dropdown */}
        {isHost && (
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('host')}
              className={`${btnBase} hover:bg-white/10 text-blue-400`}
            >
              <Shield className="w-5 h-5" />
              <span className="hidden sm:inline text-gray-200">Host</span>
            </button>

            {openMenu === 'host' && (
              <div className="absolute bottom-[calc(100%+10px)] right-0 w-52 bg-[#242429] border border-white/15 rounded-xl shadow-popover p-1.5 z-50 text-xs">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Host Controls
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onMuteAll();
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 text-white"
                >
                  <VolumeX className="w-4 h-4 text-gray-300" />
                  Mute All Participants
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onEndMeetingForAll();
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-red-500/20 text-red-400"
                >
                  <PhoneOff className="w-4 h-4" />
                  End Meeting for All
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Red Leave / End Button */}
      <div className="relative">
        <button
          type="button"
          onClick={() => (isHost ? toggleMenu('leave') : onLeave())}
          className="px-4 sm:px-5 h-[38px] rounded-xl bg-[#E02828] hover:bg-[#C62020] text-white text-[13px] font-semibold transition-colors shadow-sm"
        >
          {isHost ? 'End' : 'Leave'}
        </button>

        {isHost && openMenu === 'leave' && (
          <div className="absolute bottom-[calc(100%+10px)] right-0 w-52 bg-[#242429] border border-white/15 rounded-xl shadow-popover p-2 space-y-1.5 z-50">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onEndMeetingForAll();
              }}
              className="w-full py-2 px-3 rounded-lg bg-[#E02828] hover:bg-[#C62020] text-white text-xs font-semibold"
            >
              End Meeting for All
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onLeave();
              }}
              className="w-full py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium"
            >
              Leave Meeting
            </button>
          </div>
        )}
      </div>
    </footer>
  );
}
