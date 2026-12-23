import React, { useState, useRef, useEffect } from 'react';
import {
  Subtitles,
  Download,
  FileText,
  BookmarkCheck,
  Search,
  Mic,
  MicOff,
  AlertCircle,
} from 'lucide-react';
import { exportLiveTranscript } from '../../services/exportService';

function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Live English Speech-to-Text Transcript sidebar tab for deaf / hard-of-hearing accessibility.
 */
export function TranscriptPanel({
  transcript = [],
  messages = [],
  liveCaption,
  roomState,
  isSupported,
  isListening,
  captionsEnabled,
  micTranscribeEnabled,
  captionError,
  fontSize,
  onChangeFontSize,
  onToggleCaptions,
  onToggleMicTranscribe,
  onSaveSummary,
  notify,
}) {
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript.length, liveCaption?.text]);

  const filtered = transcript.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.text.toLowerCase().includes(q) ||
      item.speakerName.toLowerCase().includes(q)
    );
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await onSaveSummary?.();
      if (res?.ok) {
        notify?.('Saved to Summaries tab! View & export it anytime after leaving.', 'success');
      } else {
        notify?.(res?.error || 'Could not save summary.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExport = (format) => {
    const file = exportLiveTranscript({
      transcript,
      messages,
      roomState,
      format,
    });
    notify?.(`Exported ${file}`, 'success');
  };

  const textClass =
    fontSize === 'lg' ? 'text-[15.5px]' : fontSize === 'sm' ? 'text-[12px]' : 'text-[13.5px]';

  return (
    <div className="flex flex-col h-full">
      {/* Controls Bar */}
      <div className="p-3 border-b border-[#EEF1F5] bg-[#FAFBFD] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1D2433]">
            <Subtitles className="w-3.5 h-3.5 text-[#0B5CFF]" />
            English Live Transcript
          </span>
          <div className="flex items-center gap-1">
            {['sm', 'md', 'lg'].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChangeFontSize(sz)}
                className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold border transition-colors ${
                  fontSize === sz
                    ? 'bg-[#0B5CFF] text-white border-[#0B5CFF]'
                    : 'bg-white text-[#475467] border-[#D0D5DD] hover:bg-gray-50'
                }`}
                title={`Caption text size: ${sz}`}
              >
                {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleCaptions}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border inline-flex items-center justify-center gap-1 transition-colors ${
              captionsEnabled
                ? 'bg-[#EAF2FF] border-[#0B5CFF]/40 text-[#0B5CFF]'
                : 'bg-white border-[#D0D5DD] text-[#475467]'
            }`}
          >
            <Subtitles className="w-3.5 h-3.5" />
            CC Overlay {captionsEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleMicTranscribe}
            disabled={!isSupported}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-50 ${
              micTranscribeEnabled && isListening
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-white border-[#D0D5DD] text-[#475467]'
            }`}
          >
            {micTranscribeEnabled && isListening ? (
              <Mic className="w-3.5 h-3.5 animate-pulse" />
            ) : (
              <MicOff className="w-3.5 h-3.5" />
            )}
            {micTranscribeEnabled ? 'Speech ON' : 'Speech OFF'}
          </button>
        </div>

        {!isSupported && (
          <div className="flex items-start gap-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Use Chrome or Edge to transcribe your own microphone in English. You will still see live captions from others here!
            </span>
          </div>
        )}
        {captionError && (
          <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
            {captionError}
          </div>
        )}

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search spoken text..."
            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-white border border-[#D0D5DD] focus:border-[#0B5CFF] text-xs focus:outline-none"
          />
        </div>
      </div>

      {/* Live Transcript Entries */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {filtered.length === 0 && !liveCaption ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 text-[#667085]">
            <Subtitles className="w-8 h-8 text-[#CBD5E1] mb-2" />
            <p className="text-xs font-semibold text-[#344054]">
              Waiting for English speech...
            </p>
            <p className="text-[11px] mt-1">
              Unmute your microphone and speak clearly in English. Everything said appears live here and on screen for deaf participants.
            </p>
          </div>
        ) : (
          filtered.map((entry) => (
            <div key={entry.id} className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#EAECF0]">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="text-[11.5px] font-semibold text-[#0B5CFF]">
                  {entry.speakerName}
                </span>
                <span className="text-[10px] text-[#98A2B3] font-mono">
                  {fmtTime(entry.timestamp)}
                </span>
              </div>
              <p className={`${textClass} text-[#1D2433] leading-relaxed`}>{entry.text}</p>
            </div>
          ))
        )}

        {liveCaption && !liveCaption.isFinal && (
          <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-200 border-dashed">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[11.5px] font-semibold text-[#0B5CFF]">
                {liveCaption.speakerName} (typing...)
              </span>
            </div>
            <p className={`${textClass} text-[#344054] italic`}>{liveCaption.text}</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Save to Summaries + One-Click Export */}
      <div className="p-3 border-t border-[#EEF1F5] bg-[#FAFBFD] space-y-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-2 px-3 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <BookmarkCheck className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save to Summaries Tab'}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleExport('txt')}
            className="py-1.5 px-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-gray-50 text-[11.5px] font-semibold text-[#1D2433] inline-flex items-center justify-center gap-1"
          >
            <FileText className="w-3.5 h-3.5 text-[#475467]" />
            Export .txt
          </button>
          <button
            type="button"
            onClick={() => handleExport('md')}
            className="py-1.5 px-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-gray-50 text-[11.5px] font-semibold text-[#1D2433] inline-flex items-center justify-center gap-1"
          >
            <Download className="w-3.5 h-3.5 text-[#0B5CFF]" />
            Export .md
          </button>
        </div>
      </div>
    </div>
  );
}
