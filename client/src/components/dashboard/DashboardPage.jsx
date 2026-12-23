import React, { useState, useEffect, useCallback } from 'react';
import {
  ChevronRight,
  Disc,
  FileText,
  NotebookPen,
  MessageSquare,
  Users,
  Video,
  Clock,
} from 'lucide-react';
import { TopNav } from './TopNav';
import { SidebarNav } from './SidebarNav';
import { QuickActionsCard } from './QuickActionsCard';
import { HostJoinModal } from './HostJoinModal';
import { TestAVModal } from './TestAVModal';
import { SummariesView } from './views/SummariesView';
import { MeetingsView } from './views/MeetingsView';
import { NotesView } from './views/NotesView';
import { TasksView } from './views/TasksView';
import { WhiteboardView } from './views/WhiteboardView';
import { RecordingsView } from './views/RecordingsView';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';
import { api } from '../../services/api';

const TASKS_STORAGE_KEY = 'zoom_lite_tasks_v1';

const PROMO_SLIDES = [
  {
    title: 'Live English Captions Built In',
    subtitle: 'Real-time speech-to-text subtitles help deaf and hard-of-hearing participants follow every word.',
    cta: 'Start Meeting',
  },
  {
    title: 'Auto-Summaries & Transcript Export',
    subtitle: 'Every meeting saves its English transcript to the Summaries tab for one-click .txt and .md export.',
    cta: 'Open Summaries',
  },
  {
    title: 'Notes, Tasks & Whiteboard',
    subtitle: 'Lightweight built-in productivity tools right inside your sidebar with zero heavy setup.',
    cta: 'Open Notes',
  },
  {
    title: 'Zero-Install Browser Video',
    subtitle: 'Share your HTTPS link so any friend opens Zoom Lite straight in Chrome with WebRTC.',
    cta: 'Join Room',
  },
];

export function DashboardPage({
  user,
  initialMeetingId = '',
  onSignOut,
  onUpdateName,
  onEnterMeeting,
  notify,
}) {
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalMode, setModalMode] = useState(initialMeetingId ? 'join' : null);
  const [showTestAV, setShowTestAV] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [copiedPmi, setCopiedPmi] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [recentRooms, setRecentRooms] = useState([]);
  const [activityTab, setActivityTab] = useState('recordings');
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks]);

  const addTask = useCallback((text, source = 'Personal') => {
    setTasks((prev) => [
      { id: `${Date.now()}-${Math.random()}`, text, source, done: false, createdAt: Date.now() },
      ...prev,
    ]);
  }, []);

  const importActionItemsToTasks = useCallback(
    (actionItems = [], meetingTitle = 'Meeting Summary') => {
      const fresh = actionItems.map((a, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random()}`,
        text: a.text,
        source: `From: ${meetingTitle}`,
        done: false,
        createdAt: Date.now(),
      }));
      setTasks((prev) => [...fresh, ...prev]);
      setActiveSection('tasks');
      notify?.(`Added ${fresh.length} action item(s) to Tasks!`, 'success');
    },
    [notify],
  );

  const fetchRooms = useCallback(() => {
    api
      .getRooms()
      .then((res) => setRecentRooms(res?.rooms || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchRooms();
    const timer = setInterval(fetchRooms, 15000);
    return () => clearInterval(timer);
  }, [fetchRooms]);

  const handleCopyPmi = () => {
    navigator.clipboard?.writeText(user?.formattedPmi || '');
    setCopiedPmi(true);
    notify?.('Personal Meeting ID copied!', 'success');
    setTimeout(() => setCopiedPmi(false), 2000);
  };

  const handleCreateAndJoin = async (payload) => {
    const { room } = await api.createRoom({
      meetingId: payload.meetingId,
      title: payload.title,
      passcode: payload.passcode,
      requirePasscode: payload.requirePasscode,
      hostName: user?.name,
      hostEmail: user?.email,
    });
    setModalMode(null);
    onEnterMeeting({
      meetingId: room.id,
      formattedId: room.formattedId,
      title: room.title,
      passcode: room.passcode || payload.passcode || '',
      isHostRequest: true,
      name: user?.name,
      email: user?.email,
      isAudioMuted: payload.isAudioMuted,
      isVideoMuted: payload.isVideoMuted,
    });
  };

  const handleJoinExisting = async (payload) => {
    const res = await api.validateRoom({
      meetingId: payload.meetingId,
      passcode: payload.passcode,
    });
    setModalMode(null);
    onEnterMeeting({
      meetingId: res.room?.id || payload.meetingId,
      formattedId: res.room?.formattedId || payload.meetingId,
      title: res.room?.title || `Meeting ${payload.meetingId}`,
      passcode: payload.passcode || '',
      isHostRequest: false,
      name: payload.name || user?.name,
      email: user?.email,
      isAudioMuted: payload.isAudioMuted,
      isVideoMuted: payload.isVideoMuted,
    });
  };

  const handleSchedule = async (payload) => {
    const { room } = await api.createRoom({
      title: payload.title,
      passcode: payload.passcode,
      requirePasscode: payload.requirePasscode,
      scheduledFor: payload.scheduledFor,
      hostName: user?.name,
      hostEmail: user?.email,
    });
    fetchRooms();
    notify?.(`Scheduled "${room.title}"!`, 'success');
    return room;
  };

  const slide = PROMO_SLIDES[activeSlide];

  return (
    <div className="h-screen flex flex-col bg-[#FAFBFD] overflow-hidden">
      <TopNav
        user={user}
        onOpenHost={() => setModalMode('host')}
        onOpenJoin={() => setModalMode('join')}
        onOpenSchedule={() => setModalMode('schedule')}
        onSignOut={onSignOut}
        onOpenSettings={() => {
          setEditName(user?.name || '');
          setShowProfileModal(true);
        }}
        onOpenTestAV={() => setShowTestAV(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        notify={notify}
      />

      <div className="flex-1 flex overflow-hidden">
        <SidebarNav
          activeSection={activeSection}
          onSelectSection={(sec) => {
            if (sec === 'scheduler') {
              setModalMode('schedule');
              return;
            }
            if (
              ['home', 'meetings', 'recordings', 'summaries', 'notes', 'tasks', 'whiteboards'].includes(sec)
            ) {
              setActiveSection(sec);
            } else {
              notify?.(`"${sec.charAt(0).toUpperCase() + sec.slice(1)}" is not enabled in Zoom Lite to keep it lightweight.`, 'info');
            }
          }}
          isOpenMobile={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Render active interactive Dashboard tab */}
        {activeSection === 'summaries' ? (
          <SummariesView
            notify={notify}
            onImportTasks={importActionItemsToTasks}
          />
        ) : activeSection === 'meetings' ? (
          <MeetingsView
            rooms={recentRooms}
            onRefresh={fetchRooms}
            onHost={() => setModalMode('host')}
            onJoin={() => setModalMode('join')}
            onSchedule={() => setModalMode('schedule')}
            onEnterRoom={(room) => {
              if (room.hasPasscode) {
                setModalMode('join');
              } else {
                onEnterMeeting({
                  meetingId: room.id,
                  formattedId: room.formattedId,
                  title: room.title,
                  passcode: '',
                  isHostRequest: false,
                  name: user?.name,
                  email: user?.email,
                });
              }
            }}
            notify={notify}
          />
        ) : activeSection === 'notes' ? (
          <NotesView notify={notify} />
        ) : activeSection === 'tasks' ? (
          <TasksView
            tasks={tasks}
            onAddTask={addTask}
            onToggleTask={(id) =>
              setTasks((prev) =>
                prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
              )
            }
            onDeleteTask={(id) =>
              setTasks((prev) => prev.filter((t) => t.id !== id))
            }
          />
        ) : activeSection === 'whiteboards' ? (
          <WhiteboardView notify={notify} />
        ) : activeSection === 'recordings' ? (
          <RecordingsView
            onGoToSummaries={() => setActiveSection('summaries')}
            notify={notify}
          />
        ) : (
        /* Scrollable Home Workspace Area matching Screenshot 2 */
        <main className="flex-1 overflow-y-auto px-5 py-7 lg:px-10">
          <div className="max-w-[1060px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_310px] gap-6 items-start">
            {/* Center Column */}
            <div className="space-y-5 min-w-0">
              {/* User Profile Card matching Screenshot 2 */}
              <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-card p-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <Avatar name={user?.name || 'User'} size="lg" rounded="square" className="shadow-sm" />
                  <div className="min-w-0">
                    <h2 className="text-[20px] font-bold text-[#1D2433] tracking-tight truncate uppercase">
                      {user?.name || 'Guest User'}
                    </h2>
                    <p className="text-[13.5px] text-[#475467] mt-0.5">
                      Plan: <span className="font-semibold text-[#1D2433]">{user?.plan || 'Workplace Basic'}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => notify?.('You are on Workplace Basic (Unlimited Demo).', 'info')}
                    className="px-4 py-1.5 rounded-full bg-[#F2F6FF] hover:bg-[#E4EDFF] text-[#0B5CFF] text-[13px] font-semibold transition-colors"
                  >
                    Manage Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditName(user?.name || '');
                      setShowProfileModal(true);
                    }}
                    className="text-[12.5px] font-medium text-[#0B5CFF] hover:underline"
                  >
                    View Plan Details
                  </button>
                </div>
              </div>

              {/* Workplace Pro Promo Carousel Card matching Screenshot 2 */}
              <div className="relative bg-white rounded-2xl border border-[#EAECF0] shadow-card p-7 overflow-hidden">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex-1 space-y-2.5">
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-6 h-5 rounded bg-[#0B5CFF] text-white text-[9px] font-bold">
                        zoom
                      </span>
                      <span className="text-[16px] font-semibold text-[#0B5CFF]">Workplace Pro</span>
                    </div>
                    <h3 className="text-[22px] font-bold text-[#1D2433] leading-tight">
                      {slide.title}
                    </h3>
                    <p className="text-[13.5px] text-[#475467] max-w-[330px] leading-relaxed">
                      {slide.subtitle}
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeSlide === 0) setModalMode('host');
                          else if (activeSlide === 1) setActiveSection('summaries');
                          else if (activeSlide === 2) setActiveSection('notes');
                          else setModalMode('join');
                        }}
                        className="px-5 py-2 rounded-full bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-[13px] font-semibold transition-colors"
                      >
                        {slide.cta}
                      </button>
                    </div>
                  </div>

                  {/* Stylized mini meeting collage mimicking Screenshot 2 */}
                  <div className="w-[188px] h-[168px] rounded-2xl bg-gradient-to-br from-[#0B5CFF] via-[#1B4EFF] to-[#0832B0] p-3.5 relative shrink-0 shadow-inner flex flex-col justify-between">
                    <div className="grid grid-cols-2 gap-1.5 flex-1">
                      <div className="col-span-2 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center relative">
                        <Avatar name="Sydney Ren" size="sm" />
                        <span className="absolute -left-2 -top-2 text-base">😊</span>
                        <span className="absolute -right-1 top-1 text-base">👍</span>
                      </div>
                      <div className="rounded-lg bg-white/15 flex items-center justify-center">
                        <Avatar name="Brian Hayes" size="xs" />
                      </div>
                      <div className="rounded-lg bg-white/15 flex items-center justify-center">
                        <Avatar name="Sara Khan" size="xs" />
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-around text-white/80 text-[8px] font-medium">
                      <span>Audio</span>
                      <span>Video</span>
                      <span>Chat</span>
                      <span>React</span>
                    </div>
                  </div>
                </div>

                {/* Carousel next arrow */}
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % PROMO_SLIDES.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#667085]/60 hover:bg-[#475467] text-white flex items-center justify-center transition-colors"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Dots */}
              <div className="flex items-center justify-center gap-2 -mt-2">
                {PROMO_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      idx === activeSlide ? 'bg-[#667085]' : 'bg-[#D0D5DD] hover:bg-[#98A2B3]'
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>

              {/* Recent Activity Section matching Screenshot 2 */}
              <section className="pt-2">
                <h3 className="text-[20px] font-bold text-[#1D2433] mb-4">Recent activity</h3>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { id: 'recordings', label: 'Recordings', Icon: Disc, color: 'text-rose-500 bg-rose-50' },
                    { id: 'summaries', label: 'Summaries', Icon: FileText, color: 'text-blue-600 bg-blue-50' },
                    { id: 'notes', label: 'My Notes', Icon: NotebookPen, color: 'text-indigo-600 bg-indigo-50' },
                  ].map(({ id, label, Icon, color }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActivityTab(id);
                        if (id === 'summaries') setActiveSection('summaries');
                        if (id === 'notes') setActiveSection('notes');
                        if (id === 'recordings') setActiveSection('recordings');
                      }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-white border text-[13.5px] font-medium transition-all ${
                        activityTab === id
                          ? 'border-[#0B5CFF]/50 shadow-sm text-[#1D2433]'
                          : 'border-[#EAECF0] text-[#475467] hover:bg-gray-50'
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${color}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                {/* Live rooms / recent activity list */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-card divide-y divide-[#F2F4F7]">
                  {recentRooms.length > 0 ? (
                    recentRooms.map((room) => (
                      <div
                        key={room.id}
                        className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAFBFD] transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-10 rounded-xl bg-[#F2F4F7] flex items-center justify-center shrink-0">
                            <Video className={`w-5 h-5 ${room.active ? 'text-[#0B5CFF]' : 'text-[#98A2B3]'}`} />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (room.hasPasscode) {
                                  setModalMode('join');
                                } else {
                                  onEnterMeeting({
                                    meetingId: room.id,
                                    formattedId: room.formattedId,
                                    title: room.title,
                                    passcode: '',
                                    isHostRequest: false,
                                    name: user?.name,
                                    email: user?.email,
                                  });
                                }
                              }}
                              className="text-[14px] font-semibold text-[#0B5CFF] hover:underline truncate block text-left"
                            >
                              {room.title}
                            </button>
                            <p className="text-[12px] text-[#667085] flex items-center gap-2 mt-0.5">
                              <span className="font-mono">{room.formattedId}</span>
                              <span>•</span>
                              <span>Host: {room.hostName}</span>
                              {room.active && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                                  <Users className="w-3 h-3" /> {room.participantCount} live
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onEnterMeeting({
                              meetingId: room.id,
                              formattedId: room.formattedId,
                              title: room.title,
                              passcode: '',
                              isHostRequest: false,
                              name: user?.name,
                              email: user?.email,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-lg border border-[#0B5CFF]/30 text-[#0B5CFF] hover:bg-blue-50 text-xs font-semibold shrink-0"
                        >
                          Join
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center space-y-1.5">
                      <p className="text-sm font-medium text-[#344054]">
                        No active meetings yet
                      </p>
                      <p className="text-xs text-[#667085]">
                        Click the orange <strong>Host</strong> button to start your first live Zoom Lite session.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Right Column matching Screenshot 2 */}
            <div className="space-y-5">
              <QuickActionsCard
                formattedPmi={user?.formattedPmi || '362 467 8959'}
                onHost={() => setModalMode('host')}
                onJoin={() => setModalMode('join')}
                onSchedule={() => setModalMode('schedule')}
                onCopyPmi={handleCopyPmi}
                copied={copiedPmi}
                onQuickActionNotice={(label) =>
                  notify?.(
                    label === 'Meeting poll'
                      ? 'Start or join a meeting to launch Live Polls & Q&A!'
                      : `${label} opened in Zoom Lite preview.`,
                    'info',
                  )
                }
              />

              {/* Meetings Card matching Screenshot 2 */}
              <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[18px] font-bold text-[#1D2433]">Meetings</h3>
                  <button
                    type="button"
                    onClick={fetchRooms}
                    className="text-[12.5px] font-medium text-[#0B5CFF] hover:underline"
                  >
                    Visit Meetings
                  </button>
                </div>

                {recentRooms.filter((r) => r.active || r.scheduledFor).length > 0 ? (
                  <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                    {recentRooms
                      .filter((r) => r.active || r.scheduledFor)
                      .slice(0, 4)
                      .map((room) => (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() =>
                            onEnterMeeting({
                              meetingId: room.id,
                              formattedId: room.formattedId,
                              title: room.title,
                              passcode: '',
                              isHostRequest: false,
                              name: user?.name,
                              email: user?.email,
                            })
                          }
                          className="w-full text-left p-2.5 rounded-xl bg-[#F7F9FC] hover:bg-[#EAF2FF] border border-[#EAECF0] transition-colors"
                        >
                          <p className="text-[13px] font-semibold text-[#1D2433] truncate">
                            {room.title}
                          </p>
                          <p className="text-[11.5px] text-[#667085] flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {room.active ? `${room.participantCount} in room` : 'Scheduled'} • {room.formattedId}
                          </p>
                        </button>
                      ))}
                  </div>
                ) : (
                  <div className="bg-[#F4F6FA] rounded-xl py-3 px-4 text-center text-[13px] font-semibold text-[#344054] mb-4">
                    No Upcoming Meetings
                  </div>
                )}

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowTestAV(true)}
                    className="px-4 py-1.5 rounded-lg border border-[#D0D5DD] hover:border-[#0B5CFF]/50 text-[#0B5CFF] text-[12.5px] font-medium transition-colors"
                  >
                    Test Audio and Video
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
        )}
      </div>

      {/* Bottom-right floating assistant bubble matching Screenshot 2 */}
      <button
        type="button"
        onClick={() =>
          notify?.(
            'Tip: Click Host to create a meeting, then share the invite link so another PC can join!',
            'info',
          )
        }
        className="fixed bottom-5 right-5 w-12 h-12 rounded-full bg-[#4D8CFF] hover:bg-[#0B5CFF] text-white shadow-popover flex items-center justify-center transition-all hover:scale-105 z-20"
        title="Zoom Lite Help"
      >
        <MessageSquare className="w-5 h-5 fill-current" />
      </button>

      {/* Modals */}
      <HostJoinModal
        mode={modalMode}
        user={user}
        initialMeetingId={initialMeetingId}
        onClose={() => setModalMode(null)}
        onCreateAndJoin={handleCreateAndJoin}
        onJoinExisting={handleJoinExisting}
        onSchedule={handleSchedule}
      />

      <TestAVModal isOpen={showTestAV} onClose={() => setShowTestAV(false)} />

      <Modal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        title="Profile Settings"
        maxWidth="max-w-sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateName?.(editName);
            setShowProfileModal(false);
            notify?.('Display name updated!', 'success');
          }}
          className="space-y-4"
        >
          <div className="flex items-center gap-3">
            <Avatar name={editName || user?.name} size="lg" rounded="square" />
            <div>
              <p className="text-xs text-[#667085]">Signed in as</p>
              <p className="text-sm font-medium text-[#1D2433]">{user?.email}</p>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#344054] mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowProfileModal(false)}
              className="px-4 py-2 text-sm text-[#344054] hover:bg-gray-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold bg-[#0B5CFF] hover:bg-[#004EEB] text-white rounded-xl"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
