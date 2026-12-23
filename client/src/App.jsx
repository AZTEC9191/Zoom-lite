import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { SignInPage } from './components/auth/SignInPage';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { MeetingRoom } from './components/meeting/MeetingRoom';
import { ToastContainer } from './components/common/ToastContainer';
import { formatMeetingId, normalizeMeetingId } from './types/constants';

export default function App() {
  const { user, isAuthenticated, signIn, signOut, updateName } = useAuth();
  const [activeMeeting, setActiveMeeting] = useState(null);
  const [initialMeetingId, setInitialMeetingId] = useState('');
  const [toasts, setToasts] = useState([]);

  // Detect invite link query param (e.g., /?meeting=3624678959)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('meeting');
    if (id) {
      setInitialMeetingId(formatMeetingId(normalizeMeetingId(id)));
    }
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleQuickJoinMeeting = ({ meetingId, passcode, name }) => {
    const cleanId = normalizeMeetingId(meetingId);
    if (!cleanId) return;
    signIn({
      name,
      email: `${name.toLowerCase().replace(/\s+/g, '.')}@guest.zoomlite.app`,
      provider: 'Guest',
    });
    setActiveMeeting({
      meetingId: cleanId,
      formattedId: formatMeetingId(cleanId),
      title: `Meeting ${formatMeetingId(cleanId)}`,
      passcode: passcode || '',
      isHostRequest: false,
      name,
      email: '',
      isAudioMuted: false,
      isVideoMuted: false,
    });
  };

  const handleExitMeeting = useCallback(() => {
    setActiveMeeting(null);
    // Clean URL query param after leaving
    if (window.location.search.includes('meeting=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return (
    <>
      {activeMeeting ? (
        <MeetingRoom
          activeMeeting={activeMeeting}
          onExitMeeting={handleExitMeeting}
          notify={notify}
        />
      ) : isAuthenticated ? (
        <DashboardPage
          user={user}
          initialMeetingId={initialMeetingId}
          onSignOut={() => {
            signOut();
            notify('Signed out.', 'info');
          }}
          onUpdateName={updateName}
          onEnterMeeting={(payload) => setActiveMeeting(payload)}
          notify={notify}
        />
      ) : (
        <SignInPage
          onSignIn={(creds) => {
            signIn(creds);
            notify(`Welcome back, ${creds.name}!`, 'success');
          }}
          onQuickJoinMeeting={handleQuickJoinMeeting}
          notify={notify}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
