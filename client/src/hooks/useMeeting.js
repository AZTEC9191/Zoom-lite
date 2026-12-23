import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Central room collaboration hook managing participants, chat,
 * live reactions, raise hand, Polls/Q&A, shared notes, and host controls.
 */
export function useMeeting({ socket, activeMeeting, onForceMute, onExit, notify }) {
  const [roomState, setRoomState] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [transcript, setTranscript] = useState([]);
  const [liveCaption, setLiveCaption] = useState(null); // { speakerName, text, isFinal, timestamp }
  const [polls, setPolls] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [notes, setNotes] = useState({ content: '', updatedBy: '', updatedAt: Date.now(), version: 0 });
  const [reactions, setReactions] = useState([]);
  const [joining, setJoining] = useState(true);
  const [joinError, setJoinError] = useState(null);

  const notesDebounceRef = useRef(null);
  const captionFadeRef = useRef(null);

  const selfParticipant = participants.find((p) => p.socketId === socket?.id) || null;
  const isHost = Boolean(selfParticipant?.isHost || roomState?.hostSocketId === socket?.id);

  const joinRoom = useCallback(
    (payload) => {
      if (!socket) return;
      setJoining(true);
      setJoinError(null);

      socket.emit('join-room', payload, (res) => {
        setJoining(false);
        if (!res?.ok) {
          setJoinError(res?.error || 'Could not join meeting.');
          return;
        }
        setRoomState(res.room);
        setParticipants(res.room.participants || []);
        setMessages(res.room.messages || []);
        setTranscript(res.room.transcript || []);
        setPolls(res.room.polls || []);
        setQuestions(res.room.questions || []);
        if (res.room.notes) setNotes(res.room.notes);
      });
    },
    [socket],
  );

  useEffect(() => {
    if (!socket || !activeMeeting) return undefined;

    const handleParticipantsUpdated = ({ participants: list, hostSocketId, screenSharerId }) => {
      setParticipants(list || []);
      setRoomState((prev) =>
        prev ? { ...prev, hostSocketId, screenSharerId } : prev,
      );
    };

    const handleUserJoined = ({ participant, participants: list }) => {
      if (Array.isArray(list)) {
        setParticipants(list);
      } else if (participant) {
        setParticipants((prev) =>
          prev.some((p) => p.socketId === participant.socketId) ? prev : [...prev, participant],
        );
      }
    };

    const handleChatMessage = (message) => {
      setMessages((prev) => [...prev, message]);
    };

    const showLiveCaption = (payload) => {
      setLiveCaption(payload);
      if (captionFadeRef.current) clearTimeout(captionFadeRef.current);
      captionFadeRef.current = setTimeout(() => {
        setLiveCaption(null);
      }, payload.isFinal ? 5500 : 4000);
    };

    const handleCaptionInterim = (payload) => {
      showLiveCaption({ ...payload, isFinal: false });
    };

    const handleCaptionFinal = (entry) => {
      setTranscript((prev) => [...prev, entry]);
      showLiveCaption({ ...entry, isFinal: true });
    };

    const handlePollsUpdated = ({ polls: updated }) => {
      setPolls(updated || []);
    };

    const handleQuestionsUpdated = ({ questions: updated }) => {
      setQuestions(updated || []);
    };

    const handleNotesUpdated = (updatedNotes) => {
      setNotes(updatedNotes);
    };

    const handleReaction = (reaction) => {
      setReactions((prev) => [...prev, reaction]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((item) => item.id !== reaction.id));
      }, 2700);
    };

    const handleForceMute = ({ by }) => {
      onForceMute?.();
      notify?.(`${by} muted your microphone.`, 'info');
    };

    const handleKicked = ({ reason }) => {
      notify?.(reason || 'You were removed by the host.', 'error');
      onExit?.('kicked');
    };

    const handleMeetingEnded = ({ by }) => {
      notify?.(`Meeting ended by ${by || 'host'}.`, 'info');
      onExit?.('ended');
    };

    socket.on('participants-updated', handleParticipantsUpdated);
    socket.on('user-joined', handleUserJoined);
    socket.on('chat-message', handleChatMessage);
    socket.on('caption-interim', handleCaptionInterim);
    socket.on('caption-final', handleCaptionFinal);
    socket.on('polls-updated', handlePollsUpdated);
    socket.on('questions-updated', handleQuestionsUpdated);
    socket.on('notes-updated', handleNotesUpdated);
    socket.on('reaction', handleReaction);
    socket.on('force-mute', handleForceMute);
    socket.on('kicked', handleKicked);
    socket.on('meeting-ended', handleMeetingEnded);

    return () => {
      socket.off('participants-updated', handleParticipantsUpdated);
      socket.off('user-joined', handleUserJoined);
      socket.off('chat-message', handleChatMessage);
      socket.off('caption-interim', handleCaptionInterim);
      socket.off('caption-final', handleCaptionFinal);
      socket.off('polls-updated', handlePollsUpdated);
      socket.off('questions-updated', handleQuestionsUpdated);
      socket.off('notes-updated', handleNotesUpdated);
      socket.off('reaction', handleReaction);
      socket.off('force-mute', handleForceMute);
      socket.off('kicked', handleKicked);
      socket.off('meeting-ended', handleMeetingEnded);
    };
  }, [activeMeeting, notify, onExit, onForceMute, socket]);

  // Actions
  const emitMediaState = useCallback(
    (state) => socket?.emit('update-media-state', state),
    [socket],
  );

  const sendMessage = useCallback(
    (text) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      socket?.emit('chat-message', { text: clean });
    },
    [socket],
  );

  const saveSummaryNow = useCallback(
    () =>
      new Promise((resolve) => {
        socket?.emit('save-summary-now', {}, (res) => resolve(res));
      }),
    [socket],
  );

  const toggleHand = useCallback(
    (raised) => socket?.emit('toggle-hand', { raised }),
    [socket],
  );

  const sendReaction = useCallback(
    (emoji) => socket?.emit('send-reaction', { emoji }),
    [socket],
  );

  const createPoll = useCallback(
    (question, options) =>
      new Promise((resolve) => {
        socket?.emit('poll-create', { question, options }, (res) => resolve(res));
      }),
    [socket],
  );

  const votePoll = useCallback(
    (pollId, optionId) => socket?.emit('poll-vote', { pollId, optionId }),
    [socket],
  );

  const togglePoll = useCallback(
    (pollId, isOpen) => socket?.emit('poll-toggle', { pollId, isOpen }),
    [socket],
  );

  const deletePoll = useCallback(
    (pollId) => socket?.emit('poll-delete', { pollId }),
    [socket],
  );

  const askQuestion = useCallback(
    (text) =>
      new Promise((resolve) => {
        socket?.emit('qa-ask', { text }, (res) => resolve(res));
      }),
    [socket],
  );

  const upvoteQuestion = useCallback(
    (questionId) => socket?.emit('qa-upvote', { questionId }),
    [socket],
  );

  const markQuestionAnswered = useCallback(
    (questionId, isAnswered) => socket?.emit('qa-answer', { questionId, isAnswered }),
    [socket],
  );

  const updateNotes = useCallback(
    (content, authorName) => {
      setNotes((prev) => ({
        ...prev,
        content,
        updatedBy: authorName || 'You',
        updatedAt: Date.now(),
      }));
      if (notesDebounceRef.current) clearTimeout(notesDebounceRef.current);
      notesDebounceRef.current = setTimeout(() => {
        socket?.emit('notes-update', { content });
      }, 280);
    },
    [socket],
  );

  // Host Controls
  const muteAll = useCallback(() => socket?.emit('host-mute-all'), [socket]);
  const muteParticipant = useCallback(
    (targetSocketId) => socket?.emit('host-mute-participant', { targetSocketId }),
    [socket],
  );
  const lowerHand = useCallback(
    (targetSocketId) => socket?.emit('host-lower-hand', { targetSocketId }),
    [socket],
  );
  const kickParticipant = useCallback(
    (targetSocketId) => socket?.emit('host-kick-participant', { targetSocketId }),
    [socket],
  );
  const transferHost = useCallback(
    (targetSocketId) => socket?.emit('host-transfer', { targetSocketId }),
    [socket],
  );
  const endMeetingForAll = useCallback(() => socket?.emit('host-end-meeting'), [socket]);
  const leaveRoom = useCallback(() => socket?.emit('leave-room'), [socket]);

  useEffect(() => {
    return () => {
      if (notesDebounceRef.current) clearTimeout(notesDebounceRef.current);
      if (captionFadeRef.current) clearTimeout(captionFadeRef.current);
    };
  }, []);

  return {
    roomState,
    participants,
    selfParticipant,
    isHost,
    messages,
    transcript,
    liveCaption,
    polls,
    questions,
    notes,
    reactions,
    joining,
    joinError,
    joinRoom,
    emitMediaState,
    sendMessage,
    saveSummaryNow,
    toggleHand,
    sendReaction,
    createPoll,
    votePoll,
    togglePoll,
    deletePoll,
    askQuestion,
    upvoteQuestion,
    markQuestionAnswered,
    updateNotes,
    muteAll,
    muteParticipant,
    lowerHand,
    kickParticipant,
    transferHost,
    endMeetingForAll,
    leaveRoom,
  };
}
