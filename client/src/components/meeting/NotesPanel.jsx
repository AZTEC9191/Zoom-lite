import React from 'react';
import { Download, Clock, ListChecks, Heading2, FileText } from 'lucide-react';
import { exportNotesFile } from '../../services/exportService';

/**
 * SCD Custom Feature #2: Shared Session Notes & One-Click Export (.txt / .md).
 */
export function NotesPanel({
  notes,
  roomState,
  userName,
  onChangeNotes,
  notify,
}) {
  const content = notes?.content || '';
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const insertSnippet = (snippet) => {
    const next = `${content}${content.endsWith('\n') || !content ? '' : '\n'}${snippet}`;
    onChangeNotes(next, userName);
  };

  const handleExport = (format) => {
    const file = exportNotesFile({
      content,
      meetingTitle: roomState?.title,
      meetingId: roomState?.id,
      format,
    });
    notify?.(`Exported ${file}`, 'success');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Sync metadata + quick insert chips */}
      <div className="p-3 border-b border-[#EEF1F5] bg-[#FAFBFD] space-y-2">
        <div className="flex items-center justify-between text-[11px] text-[#667085]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Live shared scratchpad
          </span>
          {notes?.updatedBy && (
            <span className="truncate max-w-[140px]">Edited by {notes.updatedBy}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => insertSnippet(`\n[${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}] `)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#D0D5DD] hover:border-[#0B5CFF] text-[11px] font-medium text-[#344054]"
          >
            <Clock className="w-3 h-3" /> Timestamp
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('- [ ] ')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#D0D5DD] hover:border-[#0B5CFF] text-[11px] font-medium text-[#344054]"
          >
            <ListChecks className="w-3 h-3" /> Action item
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('\n## Topic\n- ')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#D0D5DD] hover:border-[#0B5CFF] text-[11px] font-medium text-[#344054]"
          >
            <Heading2 className="w-3 h-3" /> Section
          </button>
        </div>
      </div>

      {/* Shared textarea */}
      <div className="flex-1 p-3 flex flex-col min-h-0">
        <textarea
          value={content}
          onChange={(e) => onChangeNotes(e.target.value, userName)}
          placeholder="Take shared meeting notes here... Everyone in this meeting sees updates live!"
          className="flex-1 w-full resize-none rounded-xl border border-[#E4E7EC] focus:border-[#0B5CFF] focus:outline-none p-3 text-[13px] leading-relaxed font-mono text-[#1D2433] bg-[#FDFDFE]"
        />
        <div className="flex items-center justify-between text-[11px] text-[#98A2B3] mt-1.5 px-0.5">
          <span>{wordCount} words • {content.length} chars</span>
          <span>Auto-synced</span>
        </div>
      </div>

      {/* One-click Export Footer */}
      <div className="p-3 border-t border-[#EEF1F5] bg-[#FAFBFD] grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => handleExport('txt')}
          className="py-2 px-3 rounded-xl border border-[#D0D5DD] bg-white hover:bg-gray-50 text-xs font-semibold text-[#1D2433] inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <FileText className="w-3.5 h-3.5 text-[#475467]" />
          Export .txt
        </button>
        <button
          type="button"
          onClick={() => handleExport('md')}
          className="py-2 px-3 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Export .md
        </button>
      </div>
    </div>
  );
}
