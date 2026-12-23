import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  SquareUser,
  Wifi,
  Lock,
} from 'lucide-react';
import { formatDuration } from '../../types/constants';

export function MeetingTopBar({
  roomState,
  elapsedSeconds,
  viewMode,
  onChangeViewMode,
  isFullscreen,
  onToggleFullscreen,
  isConnected,
  notify,
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const infoRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (infoRef.current && !infoRef.current.contains(e.target)) {
        setInfoOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const inviteUrl = roomState
    ? `${window.location.origin}/?meeting=${roomState.id}`
    : window.location.origin;

  const copyInvite = () => {
    const text = `Join Zoom Lite Meeting: ${roomState?.title}\nMeeting ID: ${roomState?.formattedId}${roomState?.passcode ? `\nPasscode: ${roomState.passcode}` : ''}\nJoin Link: ${inviteUrl}`;
    navigator.clipboard?.writeText(text);
    setCopiedLink(true);
    notify?.('Meeting invite link copied!', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <header className="h-[50px] px-4 bg-[#161618] border-b border-white/10 flex items-center justify-between text-white shrink-0 z-20 select-none">
      {/* Left: Shield Meeting Info Popover + Live Title + Timer */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative" ref={infoRef}>
          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            className="flex items-center gap-1.5 p-1.5 rounded-lg bg-[#242429] hover:bg-[#32323A] text-[#23D959] transition-colors"
            title="Meeting Information"
          >
            <ShieldCheck className="w-4 h-4" />
          </button>

          {infoOpen && (
            <div className="absolute left-0 top-[calc(100%+8px)] w-[300px] bg-[#242429] border border-white/15 rounded-xl shadow-popover p-4 z-50 text-sm">
              <div className="flex items-center gap-2 text-[#23D959] font-semibold mb-2">
                <Lock className="w-4 h-4" />
                <span>Meeting Info</span>
              </div>
              <p className="font-semibold text-white text-base mb-3 truncate">
                {roomState?.title || 'Zoom Lite Meeting'}
              </p>

              <div className="space-y-2 text-xs text-gray-300">
                <div className="flex justify-between gap-2">
                  <span className="text-gray-400">Meeting ID</span>
                  <span className="font-mono font-medium text-white">
                    {roomState?.formattedId}
                  </span>
                </div>
                {roomState?.passcode && (
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-400">Passcode</span>
                    <span className="font-mono font-medium text-white">
                      {roomState.passcode}
                    </span>
                  </div>
                )}
                <div className="pt-2">
                  <span className="text-gray-400 block mb-1">Invite Link</span>
                  <div className="px-2.5 py-1.5 rounded-lg bg-black/30 font-mono text-[11px] text-gray-200 truncate">
                    {inviteUrl}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={copyInvite}
                className="mt-3 w-full py-2 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Copied Invite!' : 'Copy Invite Link'}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[13.5px] font-semibold text-white/95 truncate max-w-[200px] sm:max-w-[320px]">
            {roomState?.title || 'Zoom Lite Meeting'}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 text-[11.5px] font-mono text-gray-200 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            {formatDuration(elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={copyInvite}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[11.5px] text-gray-300 transition-colors"
            title="Copy invite link"
          >
            {copiedLink ? (
              <>
                <Check className="w-3 h-3 text-[#23D959]" /> Copied
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" /> {roomState?.formattedId}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right: Connection Pill + View Mode Switcher + Fullscreen */}
      <div className="flex items-center gap-2">
        <span
          className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium ${
            isConnected
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-amber-500/15 text-amber-300'
          }`}
        >
          <Wifi className="w-3 h-3" />
          {isConnected ? 'Live' : 'Reconnecting'}
        </span>

        <button
          type="button"
          onClick={() => onChangeViewMode(viewMode === 'gallery' ? 'speaker' : 'gallery')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#242429] hover:bg-[#32323A] text-xs font-medium text-gray-100 transition-colors"
          title="Switch video layout"
        >
          {viewMode === 'gallery' ? (
            <>
              <SquareUser className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Speaker View</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gallery View</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="p-1.5 rounded-lg bg-[#242429] hover:bg-[#32323A] text-gray-200 transition-colors"
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
