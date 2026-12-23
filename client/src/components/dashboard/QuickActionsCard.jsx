import React from 'react';
import {
  Video,
  PlusSquare,
  Calendar,
  Copy,
  Check,
  CalendarCheck,
  LayoutGrid,
  BarChart2,
} from 'lucide-react';

export function QuickActionsCard({
  formattedPmi,
  onHost,
  onJoin,
  onSchedule,
  onCopyPmi,
  copied,
  onQuickActionNotice,
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-card p-5">
      {/* 3 Iconic Action Tiles matching Screenshot 2 */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <button
          type="button"
          onClick={onHost}
          className="group flex flex-col items-center gap-2"
        >
          <span className="w-[54px] h-[54px] rounded-[16px] bg-[#F26D21] group-hover:bg-[#DC5B12] text-white flex items-center justify-center shadow-sm transition-transform group-active:scale-95">
            <Video className="w-6 h-6 fill-current" />
          </span>
          <span className="text-[12.5px] font-medium text-[#344054]">Host</span>
        </button>

        <button
          type="button"
          onClick={onJoin}
          className="group flex flex-col items-center gap-2"
        >
          <span className="w-[54px] h-[54px] rounded-[16px] bg-[#0B5CFF] group-hover:bg-[#004EEB] text-white flex items-center justify-center shadow-sm transition-transform group-active:scale-95">
            <PlusSquare className="w-6 h-6" />
          </span>
          <span className="text-[12.5px] font-medium text-[#344054]">Join</span>
        </button>

        <button
          type="button"
          onClick={onSchedule}
          className="group flex flex-col items-center gap-2"
        >
          <span className="w-[54px] h-[54px] rounded-[16px] bg-[#0B5CFF] group-hover:bg-[#004EEB] text-white flex items-center justify-center shadow-sm transition-transform group-active:scale-95">
            <Calendar className="w-6 h-6" />
          </span>
          <span className="text-[12.5px] font-medium text-[#344054]">Schedule</span>
        </button>
      </div>

      {/* Personal Meeting ID Row */}
      <div className="flex items-center justify-center gap-2 text-[12.5px] pb-4 border-b border-[#F2F4F7]">
        <span className="font-semibold text-[#1D2433]">Personal Meeting ID</span>
        <span className="text-[#475467] tabular-nums tracking-wide">{formattedPmi}</span>
        <button
          type="button"
          onClick={onCopyPmi}
          className="text-[#667085] hover:text-[#0B5CFF] p-1 rounded hover:bg-blue-50 transition-colors"
          title="Copy Personal Meeting ID"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Booking links row matching Screenshot 2 */}
      <div className="pt-4">
        <p className="text-[12.5px] font-semibold text-[#1D2433] mb-3">Booking links</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'View links', Icon: CalendarCheck },
            { label: 'Create page', Icon: LayoutGrid },
            { label: 'Meeting poll', Icon: BarChart2 },
          ].map(({ label, Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => onQuickActionNotice?.(label)}
              className="flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#EAECF0] hover:border-[#0B5CFF]/40 hover:bg-[#F5F8FF] transition-colors"
            >
              <Icon className="w-4 h-4 text-[#0B5CFF]" />
              <span className="text-[11px] font-medium text-[#344054] whitespace-nowrap">
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
