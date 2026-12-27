import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { useSocket } from '../../hooks/useSocket';
import { useMediaDevices } from '../../hooks/useMediaDevices';
import { useWebRTC } from '../../hooks/useWebRTC';
import { useMeeting } from '../../hooks/useMeeting';
import { useCaptions } from '../../hooks/useCaptions';
import { SIDEBAR_TABS } from '../../types/constants';
import { MeetingTopBar } from './MeetingTopBar';
import { VideoGrid } from './VideoGrid';
import { CaptionOverlay } from './CaptionOverlay';
import { ControlToolbar } from './ControlToolbar';
import { SidePanel } from './SidePanel';

export function MeetingRoom({ activeMeeting, onExitMeeting, notify }) {
  const { socket, isConnected } = useSocket();
  const containerRef = useRef(null);

  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768
      ? SIDEBAR_TABS.PARTICIPANTS
      : null,
  );
  const [viewMode, setViewMode] = useState('gallery'); // 'gallery' | 'speaker'
  const [pinnedSocketId, setPinnedSocketId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [captionFontSize, setCaptionFontSize] = useState('md');
  const lastSeenMsgCountRef = useRef(0);

  const media = useMediaDevices();

  const handleCleanupAndExit = useCallback(
    () => {
      webrtcRef.current?.closeAllPeers?.();
      webrtcRef.current?.stopScreenShare?.();
      media.stopLocalMedia();
      onExitMeeting?.();
    },
    [media, onExitMeeting],
  );

  const handleForceMute = useCallback(() => {
    media.toggleAudio(true);
  }, [media]);

  const meeting = useMeeting({
    socket,
    activeMeeting,
    onForceMute: handleForceMute,
    onExit: handleCleanupAndExit,
    notify,
  });

  const webrtc = useWebRTC({
    socket,
    streamRef: media.streamRef,
    onScreenShareStopped: () => {
      notify?.('Screen sharing stopped.', 'info');
    },
  });

  const captions = useCaptions({
    socket,
    isAudioMuted: media.isAudioMuted,
    userName: activeMeeting?.name,
    active: !meeting.joining && !meeting.joinError,
  });

  const webrtcRef = useRef(webrtc);
  webrtcRef.current = webrtc;

  // Initialize local camera/mic first, then join Socket.io room
  useEffect(() => {
    if (!socket || !activeMeeting) return undefined;
    let cancelled = false;

    const boot = async () => {
      const acquired = await media.startLocalMedia({
        audioEnabled: !activeMeeting.isAudioMuted,
        videoEnabled: !activeMeeting.isVideoMuted,
      });

      if (cancelled) {
        acquired?.getTracks?.().forEach((t) => t.stop());
        return;
      }

      const hasAudio = Boolean(acquired && acquired.getAudioTracks().length > 0);
      const hasVideo = Boolean(acquired && acquired.getVideoTracks().length > 0);

      meeting.joinRoom({
        meetingId: activeMeeting.meetingId,
        passcode: activeMeeting.passcode || '',
        name: activeMeeting.name,
        email: activeMeeting.email || '',
        title: activeMeeting.title,
        isHostRequest: Boolean(activeMeeting.isHostRequest),
        isAudioMuted: hasAudio ? Boolean(activeMeeting.isAudioMuted) : true,
        isVideoMuted: hasVideo ? Boolean(activeMeeting.isVideoMuted) : true,
      });
    };

    boot();

    return () => {
      cancelled = true;
      webrtcRef.current?.closeAllPeers?.();
      media.stopLocalMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMeeting?.meetingId, socket]);

  // Show gentle notice if mic/cam unavailable
  useEffect(() => {
    if (media.mediaError) {
      notify?.(media.mediaError, 'info');
    }
  }, [media.mediaError, notify]);

  // Meeting elapsed timer
  useEffect(() => {
    const start = meeting.roomState?.startedAt || Date.now();
    const interval = setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [meeting.roomState?.startedAt]);

  // Track unread chat messages when Chat tab is closed
  useEffect(() => {
    const nonSystem = meeting.messages.filter((m) => !m.isSystem);
    if (activeTab === SIDEBAR_TABS.CHAT) {
      lastSeenMsgCountRef.current = nonSystem.length;
      setUnreadChatCount(0);
    } else if (nonSystem.length > lastSeenMsgCountRef.current) {
      setUnreadChatCount(nonSystem.length - lastSeenMsgCountRef.current);
    }
  }, [meeting.messages, activeTab]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleToggleAudio = useCallback(() => {
    const nextMuted = media.toggleAudio();
    meeting.emitMediaState({ isAudioMuted: nextMuted });
  }, [media, meeting]);

  const handleToggleVideo = useCallback(() => {
    const nextMuted = media.toggleVideo();
    meeting.emitMediaState({ isVideoMuted: nextMuted });
  }, [media, meeting]);

  // Keyboard shortcuts: M = Mute/Unmute, V = Start/Stop Video (when not typing)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleAudio();
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        handleToggleVideo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleAudio, handleToggleVideo]);

  const handleSelectAudioDevice = async (deviceId) => {
    const track = await media.switchAudioDevice(deviceId);
    if (track) await webrtc.replaceTrackAcrossPeers('audio', track, media.streamRef.current);
  };

  const handleSelectVideoDevice = async (deviceId) => {
    const track = await media.switchVideoDevice(deviceId);
    if (track && !webrtc.isScreenSharing) {
      await webrtc.replaceTrackAcrossPeers('video', track, media.streamRef.current);
    }
  };

  const handleToggleScreenShare = async () => {
    try {
      if (webrtc.isScreenSharing) {
        await webrtc.stopScreenShare();
      } else {
        const started = await webrtc.startScreenShare();
        if (started) notify?.('You are now sharing your screen.', 'success');
      }
    } catch (err) {
      if (err?.name !== 'NotAllowedError') {
        notify?.(err.message || 'Could not start screen sharing.', 'error');
      }
    }
  };

  const handleLeave = () => {
    meeting.leaveRoom();
    handleCleanupAndExit();
  };

  const handleEndAll = () => {
    meeting.endMeetingForAll();
    handleCleanupAndExit();
  };

  const handleToggleTab = (tab) => {
    setActiveTab((prev) => (prev === tab ? null : tab));
  };

  // Loading state
  if (meeting.joining) {
    return (
      <div className="h-screen bg-[#1A1A1D] text-white flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-[#0B5CFF] animate-spin" />
        <p className="text-base font-medium">Joining {activeMeeting?.title || 'meeting'}...</p>
        <p className="text-xs text-gray-400">Connecting audio, video & signaling</p>
      </div>
    );
  }

  // Join error state (e.g., wrong passcode)
  if (meeting.joinError) {
    return (
      <div className="h-screen bg-[#1A1A1D] text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-400" />
        <h2 className="text-xl font-semibold">Unable to join meeting</h2>
        <p className="text-sm text-gray-300 max-w-sm">{meeting.joinError}</p>
        <button
          type="button"
          onClick={handleCleanupAndExit}
          className="px-5 py-2.5 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] text-sm font-semibold"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const openPollsCount = meeting.polls.filter((p) => p.isOpen).length;

  return (
    <div
      ref={containerRef}
      className="h-[100dvh] w-screen flex flex-col bg-[#1A1A1D] overflow-hidden select-none"
    >
      <MeetingTopBar
        roomState={meeting.roomState}
        elapsedSeconds={elapsedSeconds}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        isConnected={isConnected}
        notify={notify}
      />

      {/* Main Content: Video Stage + Side Panel */}
      <div className="flex-1 flex overflow-hidden relative min-h-0">
        <div className="flex-1 flex flex-col relative overflow-hidden min-w-0 min-h-0">
          <VideoGrid
            participants={meeting.participants}
            localSocketId={socket?.id}
            localStream={media.localStream}
            remoteStreams={webrtc.remoteStreams}
            screenStream={webrtc.screenStream}
            isScreenSharing={webrtc.isScreenSharing}
            screenSharerId={meeting.roomState?.screenSharerId}
            isLocalSpeaking={media.isSpeaking}
            viewMode={viewMode}
            pinnedSocketId={pinnedSocketId}
            onPinParticipant={(id) => {
              setPinnedSocketId(id);
              if (meeting.participants.length > 1) setViewMode('speaker');
            }}
            reactions={meeting.reactions}
          />
          <CaptionOverlay
            liveCaption={meeting.liveCaption}
            visible={captions.captionsEnabled}
            isListening={captions.isListening}
            isSupported={captions.isSupported}
            fontSize={captionFontSize}
          />
        </div>

        <SidePanel
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onClose={() => setActiveTab(null)}
          participantCount={meeting.participants.length}
          childrenProps={{
            participants: {
              participants: meeting.participants,
              localSocketId: socket?.id,
              isHost: meeting.isHost,
              onMuteParticipant: meeting.muteParticipant,
              onLowerHand: meeting.lowerHand,
              onKickParticipant: meeting.kickParticipant,
              onTransferHost: meeting.transferHost,
              onMuteAll: () => {
                meeting.muteAll();
                notify?.('Muted all participants.', 'info');
              },
            },
            chat: {
              messages: meeting.messages,
              localSocketId: socket?.id,
              onSendMessage: meeting.sendMessage,
            },
            transcript: {
              transcript: meeting.transcript,
              messages: meeting.messages,
              liveCaption: meeting.liveCaption,
              roomState: meeting.roomState,
              isSupported: captions.isSupported,
              isListening: captions.isListening,
              captionsEnabled: captions.captionsEnabled,
              micTranscribeEnabled: captions.micTranscribeEnabled,
              captionError: captions.captionError,
              fontSize: captionFontSize,
              onChangeFontSize: setCaptionFontSize,
              onToggleCaptions: captions.toggleCaptions,
              onToggleMicTranscribe: captions.toggleMicTranscribe,
              onSaveSummary: meeting.saveSummaryNow,
              notify,
            },
            polls: {
              polls: meeting.polls,
              questions: meeting.questions,
              localSocketId: socket?.id,
              isHost: meeting.isHost,
              onCreatePoll: meeting.createPoll,
              onVotePoll: meeting.votePoll,
              onTogglePoll: meeting.togglePoll,
              onDeletePoll: meeting.deletePoll,
              onAskQuestion: meeting.askQuestion,
              onUpvoteQuestion: meeting.upvoteQuestion,
              onMarkAnswered: meeting.markQuestionAnswered,
              notify,
            },
            notes: {
              notes: meeting.notes,
              roomState: meeting.roomState,
              userName: activeMeeting?.name,
              onChangeNotes: meeting.updateNotes,
              notify,
            },
          }}
        />
      </div>

      <ControlToolbar
        isAudioMuted={media.isAudioMuted}
        isVideoMuted={media.isVideoMuted}
        isScreenSharing={webrtc.isScreenSharing}
        isHandRaised={Boolean(meeting.selfParticipant?.isHandRaised)}
        isHost={meeting.isHost}
        captionsEnabled={captions.captionsEnabled}
        isListening={captions.isListening}
        transcriptCount={meeting.transcript.length}
        participantCount={meeting.participants.length}
        unreadChatCount={unreadChatCount}
        pollBadgeCount={openPollsCount}
        activeTab={activeTab}
        devices={media.devices}
        selectedAudioId={media.selectedAudioId}
        selectedVideoId={media.selectedVideoId}
        onToggleAudio={handleToggleAudio}
        onToggleVideo={handleToggleVideo}
        onSelectAudioDevice={handleSelectAudioDevice}
        onSelectVideoDevice={handleSelectVideoDevice}
        onToggleTab={handleToggleTab}
        onToggleScreenShare={handleToggleScreenShare}
        onToggleHand={() => meeting.toggleHand()}
        onSendReaction={meeting.sendReaction}
        onMuteAll={() => {
          meeting.muteAll();
          notify?.('Muted all participants.', 'info');
        }}
        onLeave={handleLeave}
        onEndMeetingForAll={handleEndAll}
      />
    </div>
  );
}
