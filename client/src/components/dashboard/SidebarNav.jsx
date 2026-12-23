import React from 'react';
import {
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

const PRODUCTS = [
  { id: 'ai', label: 'AI', badge: 'New', external: true },
  { id: 'meetings', label: 'Meetings' },
  { id: 'recordings', label: 'Recordings' },
  { id: 'summaries', label: 'Summaries' },
  { id: 'hub', label: 'Hub', badge: 'New', external: true },
  { id: 'whiteboards', label: 'Whiteboards' },
  { id: 'notes', label: 'Notes' },
  { id: 'clips', label: 'Clips', external: true },
  { id: 'canvas', label: 'Canvas', external: true },
  { id: 'paper', label: 'Paper', external: true },
  { id: 'sheets', label: 'Sheets', external: true },
  { id: 'slides', label: 'Slides', external: true },
  { id: 'tasks', label: 'Tasks' },
  { id: 'scheduler', label: 'Scheduler' },
];

export function SidebarNav({ activeSection, onSelectSection, isOpenMobile, onCloseMobile }) {
  const navContent = (
    <aside className="w-[220px] bg-[#F7F9FC] border-r border-[#EEF1F5] h-full flex flex-col py-3 px-2.5 overflow-y-auto shrink-0 select-none">
      <button
        type="button"
        onClick={() => {
          onSelectSection('home');
          onCloseMobile?.();
        }}
        className={`w-full text-left px-3 py-2 rounded-lg text-[13.5px] font-medium transition-colors mb-3 ${
          activeSection === 'home'
            ? 'bg-[#EAF2FF] text-[#0B5CFF] font-semibold'
            : 'text-[#344054] hover:bg-[#EDF1F7]'
        }`}
      >
        Home
      </button>

      <div className="px-3 mb-2 text-[11.5px] font-medium text-[#667085]">My Products</div>

      <div className="space-y-0.5">
        {PRODUCTS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile?.();
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13.5px] transition-colors ${
                isActive
                  ? 'bg-[#EAF2FF] text-[#0B5CFF] font-semibold'
                  : 'text-[#344054] hover:bg-[#EDF1F7]'
              }`}
            >
              <span>{item.label}</span>
              <span className="flex items-center gap-1.5">
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-white text-[#475467] border border-[#D0D5DD]">
                    {item.badge}
                  </span>
                )}
                {item.external && (
                  <ExternalLink className="w-3.5 h-3.5 text-[#98A2B3]" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onSelectSection('discover')}
        className="w-full text-left px-3 py-2.5 mt-2 text-[13px] font-medium text-[#344054] hover:bg-[#EDF1F7] rounded-lg"
      >
        Discover More Products
      </button>

      <div className="mt-6 pt-3 border-t border-[#E6EAF0] space-y-1">
        {['My account', 'Admin', 'Support'].map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => onSelectSection(label.toLowerCase())}
            className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-[#344054] hover:bg-[#EDF1F7] rounded-lg transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5 text-[#667085]" />
            {label}
          </button>
        ))}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{navContent}</div>

      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={onCloseMobile} />
          <div className="relative z-10 h-full shadow-xl">{navContent}</div>
        </div>
      )}
    </>
  );
}
