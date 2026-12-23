import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Download, FileText, NotebookPen } from 'lucide-react';
import { exportNotesFile } from '../../../services/exportService';

const NOTES_STORAGE_KEY = 'zoom_lite_personal_notes_v1';

export function NotesView({ notify }) {
  const [notes, setNotes] = useState(() => {
    try {
      const saved = localStorage.getItem(NOTES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      {
        id: 'welcome-note',
        title: 'SCD Project Meeting Notes',
        content:
          '# Zoom Lite Accessibility Upgrade\n\n## Features\n- Live English Speech-to-Text Captions\n- Summaries Tab with Transcript Export\n\n## Next Steps\n- [ ] Test with a second PC over Cloudflare tunnel',
        updatedAt: Date.now(),
      },
    ];
  });
  const [activeId, setActiveId] = useState(notes[0]?.id || null);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  const activeNote = notes.find((n) => n.id === activeId) || null;

  const createNote = () => {
    const item = {
      id: `${Date.now()}`,
      title: `Untitled Note ${notes.length + 1}`,
      content: `# Untitled Note\nDate: ${new Date().toLocaleDateString()}\n\n- `,
      updatedAt: Date.now(),
    };
    setNotes((prev) => [item, ...prev]);
    setActiveId(item.id);
  };

  const updateActive = (patch) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeId ? { ...n, ...patch, updatedAt: Date.now() } : n,
      ),
    );
  };

  const deleteNote = (id) => {
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    if (activeId === id) setActiveId(next[0]?.id || null);
    notify?.('Note deleted.', 'info');
  };

  const handleExport = (format) => {
    if (!activeNote) return;
    const file = exportNotesFile({
      content: activeNote.content,
      meetingTitle: activeNote.title,
      meetingId: 'personal',
      format,
    });
    notify?.(`Exported ${file}`, 'success');
  };

  return (
    <div className="flex-1 flex bg-white overflow-hidden">
      {/* Note List */}
      <div className="w-[260px] border-r border-[#EAECF0] flex flex-col bg-[#FAFBFD] shrink-0">
        <div className="p-4 border-b border-[#EAECF0] flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-[#1D2433] flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-[#0B5CFF]" />
            Notes
          </h2>
          <button
            type="button"
            onClick={createNote}
            className="p-1.5 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white"
            title="New note"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {notes.map((n) => (
            <div
              key={n.id}
              onClick={() => setActiveId(n.id)}
              className={`group p-3 rounded-xl cursor-pointer transition-colors ${
                n.id === activeId
                  ? 'bg-[#EAF2FF] border border-[#C9DFFE]'
                  : 'hover:bg-white border border-transparent'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#1D2433] truncate">
                  {n.title || 'Untitled Note'}
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNote(n.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-[#98A2B3] hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-[#667085] mt-1">
                {new Date(n.updatedAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeNote ? (
          <>
            <div className="px-6 py-4 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => updateActive({ title: e.target.value })}
                className="text-[20px] font-bold text-[#1D2433] focus:outline-none flex-1 min-w-[180px]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExport('txt')}
                  className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#344054] inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" /> Export .txt
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('md')}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export .md
                </button>
              </div>
            </div>
            <textarea
              value={activeNote.content}
              onChange={(e) => updateActive({ content: e.target.value })}
              placeholder="Write your notes here (saved automatically in your browser)..."
              className="flex-1 p-6 resize-none focus:outline-none text-[14px] leading-relaxed font-mono text-[#1D2433]"
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-[#667085]">
            Click + to create a note.
          </div>
        )}
      </div>
    </div>
  );
}
