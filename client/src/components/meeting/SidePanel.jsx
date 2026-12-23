import React from 'react';
import { X } from 'lucide-react';
import { SIDEBAR_TABS } from '../../types/constants';
import { ParticipantsPanel } from './ParticipantsPanel';
import { ChatPanel } from './ChatPanel';
import { TranscriptPanel } from './TranscriptPanel';
import { PollsQAPanel } from './PollsQAPanel';
import { NotesPanel } from './NotesPanel';

const TAB_LABELS = {
  [SIDEBAR_TABS.PARTICIPANTS]: 'Participants',
  [SIDEBAR_TABS.CHAT]: 'Meeting Chat',
  [SIDEBAR_TABS.TRANSCRIPT]: 'Live Captions (EN)',
  [SIDEBAR_TABS.POLLS]: 'Polls & Q&A',
  [SIDEBAR_TABS.NOTES]: 'Session Notes',
};

export function SidePanel({
  activeTab,
  onSelectTab,
  onClose,
  participantCount,
  childrenProps,
}) {
  if (!activeTab) return null;

  const title =
    activeTab === SIDEBAR_TABS.PARTICIPANTS
      ? `Participants (${participantCount})`
      : TAB_LABELS[activeTab];

  return (
    <aside className="w-full sm:w-[340px] bg-white border-l border-[#E4E7EC] flex flex-col shrink-0 h-full absolute sm:relative inset-0 sm:inset-auto z-40">
      {/* Header */}
      <div className="h-[50px] px-4 border-b border-[#EEF1F5] flex items-center justify-between shrink-0">
        <h2 className="text-[14.5px] font-semibold text-[#1D2433]">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-[#667085]"
          aria-label="Close panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick mini tab strip */}
      <div className="grid grid-cols-5 border-b border-[#EEF1F5] text-[10.5px] font-medium shrink-0">
        {[
          { id: SIDEBAR_TABS.PARTICIPANTS, label: 'People' },
          { id: SIDEBAR_TABS.CHAT, label: 'Chat' },
          { id: SIDEBAR_TABS.TRANSCRIPT, label: 'CC (EN)' },
          { id: SIDEBAR_TABS.POLLS, label: 'Polls' },
          { id: SIDEBAR_TABS.NOTES, label: 'Notes' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`py-2 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-[#0B5CFF] text-[#0B5CFF] font-semibold bg-blue-50/40'
                : 'border-transparent text-[#667085] hover:text-[#1D2433]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Panel Content */}
      <div className="flex-1 min-h-0">
        {activeTab === SIDEBAR_TABS.PARTICIPANTS && (
          <ParticipantsPanel {...childrenProps.participants} />
        )}
        {activeTab === SIDEBAR_TABS.CHAT && <ChatPanel {...childrenProps.chat} />}
        {activeTab === SIDEBAR_TABS.TRANSCRIPT && (
          <TranscriptPanel {...childrenProps.transcript} />
        )}
        {activeTab === SIDEBAR_TABS.POLLS && <PollsQAPanel {...childrenProps.polls} />}
        {activeTab === SIDEBAR_TABS.NOTES && <NotesPanel {...childrenProps.notes} />}
      </div>
    </aside>
  );
}
