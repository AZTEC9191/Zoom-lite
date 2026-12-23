import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Info,
  Download,
  FileText,
  Trash2,
  RotateCcw,
  Eye,
  Copy,
  Check,
  CheckCircle2,
  X,
  Subtitles,
  MessageSquare,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { api } from '../../../services/api';
import { exportSummaryFile } from '../../../services/exportService';
import { Modal } from '../../common/Modal';

function formatDate(ts) {
  return new Date(ts).toLocaleString([], {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function defaultFromDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

function defaultToDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Pixel-faithful Zoom "Summaries" page matching the uploaded screenshot,
 * powered by real saved English speech-to-text transcripts & smart summaries.
 */
export function SummariesView({ notify, onImportTasks }) {
  const [scope, setScope] = useState('mine'); // 'mine' | 'shared' | 'trash'
  const [searchInput, setSearchInput] = useState('');
  const [fromDate, setFromDate] = useState(defaultFromDate());
  const [toDate, setToDate] = useState(defaultToDate());
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBanner, setShowBanner] = useState(true);
  const [activeSummary, setActiveSummary] = useState(null);
  const [modalTab, setModalTab] = useState('summary'); // 'summary' | 'transcript' | 'chat'
  const [copied, setCopied] = useState(false);

  const loadSummaries = useCallback(
    async (opts = {}) => {
      setLoading(true);
      try {
        const res = await api.getSummaries({
          scope: opts.scope ?? scope,
          search: opts.search ?? searchInput,
          from: opts.from ?? fromDate,
          to: opts.to ?? toDate,
        });
        setSummaries(res.summaries || []);
        setSelectedIds([]);
      } catch (err) {
        notify?.(err.message || 'Could not load summaries.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [scope, searchInput, fromDate, toDate, notify],
  );

  useEffect(() => {
    loadSummaries({ scope });
  }, [scope]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadSummaries({ scope, search: searchInput, from: fromDate, to: toDate });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === summaries.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(summaries.map((s) => s.id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleExport = (record, format) => {
    const file = exportSummaryFile(record, format);
    if (file) notify?.(`Exported ${file}`, 'success');
  };

  const handleTrash = async (id) => {
    await api.trashSummary(id);
    notify?.('Moved summary to Trash.', 'info');
    if (activeSummary?.id === id) setActiveSummary(null);
    loadSummaries();
  };

  const handleRestore = async (id) => {
    await api.restoreSummary(id);
    notify?.('Restored summary to My Summaries.', 'success');
    loadSummaries();
  };

  const handleDeleteForever = async (id) => {
    await api.deleteSummary(id);
    notify?.('Summary permanently deleted.', 'info');
    if (activeSummary?.id === id) setActiveSummary(null);
    loadSummaries();
  };

  const handleCopySummary = (record) => {
    const lines = [
      record.topic,
      `ID: ${record.formattedId} | Host: ${record.hostName} | Date: ${formatDate(record.createdAt)}`,
      '',
      'SUMMARY:',
      record.summary?.overview || '',
      '',
      'ENGLISH TRANSCRIPT:',
      ...(record.transcript || []).map(
        (t) => `[${new Date(t.timestamp).toLocaleTimeString()}] ${t.speakerName}: ${t.text}`,
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopied(true);
    notify?.('Copied summary & transcript!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-y-auto">
      {/* Top Green Announcement Banner matching uploaded screenshot */}
      {showBanner && (
        <div className="px-6 py-2.5 bg-[#E7F6EC] border-b border-[#CBEAD5] flex items-center justify-between gap-3 text-[13px] text-[#1D2433]">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#0D9448] shrink-0" />
            <span className="truncate">
              <strong>Live English Captions &amp; Auto-Summaries active!</strong>{' '}
              Every meeting saves spoken English transcripts here so you can export them anytime.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="text-[#475467] hover:text-[#1D2433] p-0.5 shrink-0"
            aria-label="Dismiss banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="px-6 lg:px-10 py-7 max-w-[1160px] w-full">
        <h1 className="text-[22px] font-bold text-[#1D2433] mb-5">Summaries</h1>

        {/* Sub-tabs matching screenshot: My Summaries | Shared with me | Trash */}
        <div className="flex items-center gap-6 border-b border-[#E4E7EC] mb-5">
          {[
            { id: 'mine', label: 'My Summaries' },
            { id: 'shared', label: 'Shared with me' },
            { id: 'trash', label: 'Trash' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`pb-2.5 text-[14px] border-b-2 -mb-px transition-colors ${
                scope === tab.id
                  ? 'border-[#0B5CFF] text-[#1D2433] font-semibold'
                  : 'border-transparent text-[#667085] hover:text-[#1D2433]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Soft blue info callout bar matching screenshot */}
        <div className="mb-5 px-4 py-3 rounded-xl bg-[#F2F7FF] border border-[#C9DFFE] flex items-center gap-2.5 text-[13px] text-[#344054]">
          <Info className="w-4 h-4 text-[#0B5CFF] shrink-0" />
          <span>
            Meeting transcripts are generated live in English from microphone speech (Web Speech API) and auto-saved when a meeting ends or when you click <strong>Save to Summaries Tab</strong> inside a meeting.
          </span>
        </div>

        {/* Filter Row matching screenshot */}
        <form
          onSubmit={handleSearch}
          className="flex flex-wrap items-center gap-3 mb-5"
        >
          <div className="relative w-full sm:w-[250px]">
            <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by topic or Meeting ID"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#D0D5DD] focus:border-[#0B5CFF] text-[13px] focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#D0D5DD] bg-white text-[12.5px] text-[#344054]">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="focus:outline-none bg-transparent text-[12.5px]"
            />
            <span className="text-[#98A2B3]">-</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="focus:outline-none bg-transparent text-[12.5px]"
            />
            <Calendar className="w-3.5 h-3.5 text-[#667085] ml-1" />
          </div>

          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-[13px] font-semibold transition-colors"
          >
            Search
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                for (const id of selectedIds) {
                  if (scope === 'trash') await api.deleteSummary(id);
                  else await api.trashSummary(id);
                }
                notify?.(
                  scope === 'trash' ? 'Deleted selected summaries.' : 'Moved selected summaries to Trash.',
                  'info',
                );
                loadSummaries();
              }}
              className="h-9 px-3 rounded-lg border border-red-200 bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
            >
              {scope === 'trash' ? 'Delete Selected' : `Move ${selectedIds.length} to Trash`}
            </button>
          )}
        </form>

        {/* Data Table matching screenshot */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAECF0] text-[12.5px] font-semibold text-[#667085]">
                <th className="py-3 pl-2 pr-3 w-10">
                  <input
                    type="checkbox"
                    checked={summaries.length > 0 && selectedIds.length === summaries.length}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 accent-[#0B5CFF] rounded"
                  />
                </th>
                <th className="py-3 pr-4">Topic</th>
                <th className="py-3 pr-4">ID</th>
                <th className="py-3 pr-4">Host</th>
                <th className="py-3 pr-4">Date Created</th>
                <th className="py-3 pr-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7] text-[13px]">
              {!loading && summaries.length > 0 && summaries.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAFBFD] transition-colors">
                  <td className="py-3.5 pl-2 pr-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-4 h-4 accent-[#0B5CFF] rounded"
                    />
                  </td>
                  <td className="py-3.5 pr-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSummary(item);
                        setModalTab('summary');
                      }}
                      className="font-semibold text-[#0B5CFF] hover:underline text-left"
                    >
                      {item.topic}
                    </button>
                    <div className="text-[11px] text-[#667085] mt-0.5 flex items-center gap-2">
                      <span>{item.summary?.stats?.transcriptCount || 0} spoken lines</span>
                      <span>•</span>
                      <span>{item.summary?.stats?.durationLabel || '—'}</span>
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-[#475467] whitespace-nowrap">
                    {item.formattedId}
                  </td>
                  <td className="py-3.5 pr-4 text-[#344054] whitespace-nowrap">
                    {item.hostName}
                  </td>
                  <td className="py-3.5 pr-4 text-[#475467] whitespace-nowrap">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="py-3.5 pr-2">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSummary(item);
                          setModalTab('summary');
                        }}
                        className="p-1.5 rounded-lg border border-[#E4E7EC] hover:bg-blue-50 hover:text-[#0B5CFF] text-[#475467]"
                        title="View summary & transcript"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport(item, 'txt')}
                        className="px-2 py-1 rounded-lg border border-[#E4E7EC] hover:bg-gray-100 text-[11px] font-semibold text-[#344054]"
                        title="Export as .txt"
                      >
                        .txt
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport(item, 'md')}
                        className="px-2 py-1 rounded-lg bg-[#EAF2FF] hover:bg-[#DCE9FF] text-[11px] font-semibold text-[#0B5CFF]"
                        title="Export as .md"
                      >
                        .md
                      </button>
                      {scope === 'trash' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRestore(item.id)}
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600"
                            title="Restore"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteForever(item.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                            title="Delete permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTrash(item.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-[#98A2B3] hover:text-red-600"
                          title="Move to trash"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Empty State matching the blue box illustration in Screenshot */}
          {!loading && summaries.length === 0 && (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <svg width="110" height="90" viewBox="0 0 110 90" fill="none" aria-hidden="true" className="mb-3">
                <ellipse cx="55" cy="79" rx="34" ry="6" fill="#E8EEF8" />
                <path d="M25 36L55 24L85 36L55 48L25 36Z" fill="#0B5CFF" />
                <path d="M25 36L14 27L44 16L55 24L25 36Z" fill="#4D8CFF" />
                <path d="M85 36L96 27L66 16L55 24L85 36Z" fill="#3B82F6" />
                <path d="M25 36V64L55 76V48L25 36Z" fill="#1D6BFF" />
                <path d="M85 36V64L55 76V48L85 36Z" fill="#004EEB" />
                <path d="M25 36L55 48L46 60L17 48L25 36Z" fill="#6AA1FF" opacity="0.95" />
                <path d="M85 36L55 48L64 60L93 48L85 36Z" fill="#3E82FF" opacity="0.95" />
              </svg>
              <p className="text-[14px] font-semibold text-[#1D2433]">No Data</p>
              <p className="text-[12.5px] text-[#667085] mt-1 max-w-sm">
                Start a meeting and speak in English with <strong>Captions</strong> enabled. Your transcript &amp; summary will appear right here for one-click export.
              </p>
            </div>
          )}

          {loading && (
            <div className="py-16 text-center text-sm text-[#667085]">Loading summaries...</div>
          )}
        </div>
      </div>

      {/* Full Summary & Transcript Viewer Modal */}
      <Modal
        isOpen={Boolean(activeSummary)}
        onClose={() => setActiveSummary(null)}
        title={activeSummary?.topic || 'Meeting Summary'}
        maxWidth="max-w-2xl"
      >
        {activeSummary && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#667085]">
              <span>
                ID: <strong className="font-mono text-[#1D2433]">{activeSummary.formattedId}</strong> • Host:{' '}
                <strong className="text-[#1D2433]">{activeSummary.hostName}</strong> •{' '}
                {formatDate(activeSummary.createdAt)}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0B5CFF] font-semibold">
                {activeSummary.summary?.stats?.durationLabel || '—'}
              </span>
            </div>

            {/* Viewer Sub-tabs */}
            <div className="flex gap-2 border-b border-[#EAECF0]">
              {[
                { id: 'summary', label: 'Summary', Icon: Sparkles },
                { id: 'transcript', label: `Transcript (${activeSummary.transcript?.length || 0})`, Icon: Subtitles },
                { id: 'chat', label: `Chat (${activeSummary.chatMessages?.length || 0})`, Icon: MessageSquare },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setModalTab(id)}
                  className={`inline-flex items-center gap-1.5 pb-2 px-1 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                    modalTab === id
                      ? 'border-[#0B5CFF] text-[#0B5CFF]'
                      : 'border-transparent text-[#667085] hover:text-[#1D2433]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="max-h-[340px] overflow-y-auto space-y-3 pr-1">
              {modalTab === 'summary' && (
                <>
                  <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#DCE8FF]">
                    <p className="text-xs font-bold text-[#0B5CFF] uppercase tracking-wide mb-1">
                      Overview
                    </p>
                    <p className="text-[13.5px] text-[#1D2433] leading-relaxed">
                      {activeSummary.summary?.overview}
                    </p>
                  </div>

                  {activeSummary.summary?.keyTopics?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#344054] mb-1.5">Key Topics</p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeSummary.summary.keyTopics.map((topic) => (
                          <span
                            key={topic}
                            className="px-2.5 py-1 rounded-full bg-[#F2F4F7] text-[#344054] text-xs font-medium"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeSummary.summary?.actionItems?.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-xs font-semibold text-[#344054]">Detected Action Items</p>
                        {onImportTasks && (
                          <button
                            type="button"
                            onClick={() => onImportTasks(activeSummary.summary.actionItems, activeSummary.topic)}
                            className="text-[11.5px] font-semibold text-[#0B5CFF] hover:underline"
                          >
                            + Add all to Tasks
                          </button>
                        )}
                      </div>
                      <ul className="space-y-1.5">
                        {activeSummary.summary.actionItems.map((item, idx) => (
                          <li
                            key={idx}
                            className="text-xs bg-[#FAFBFD] border border-[#EAECF0] rounded-lg p-2.5 text-[#1D2433]"
                          >
                            <span className="font-semibold text-[#0B5CFF] mr-1.5">{item.speaker}:</span>
                            {item.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}

              {modalTab === 'transcript' && (
                (activeSummary.transcript || []).length === 0 ? (
                  <p className="text-xs text-[#667085] py-8 text-center">
                    No English speech-to-text captions were recorded for this meeting.
                  </p>
                ) : (
                  activeSummary.transcript.map((t) => (
                    <div key={t.id} className="p-2.5 rounded-lg bg-[#F7F9FC] border border-[#EAECF0]">
                      <div className="flex justify-between text-[11px] mb-0.5">
                        <span className="font-semibold text-[#0B5CFF]">{t.speakerName}</span>
                        <span className="font-mono text-[#98A2B3]">
                          {new Date(t.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#1D2433]">{t.text}</p>
                    </div>
                  ))
                )
              )}

              {modalTab === 'chat' && (
                (activeSummary.chatMessages || []).length === 0 ? (
                  <p className="text-xs text-[#667085] py-8 text-center">
                    No chat messages in this meeting.
                  </p>
                ) : (
                  activeSummary.chatMessages.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-lg bg-[#F7F9FC] border border-[#EAECF0]">
                      <div className="flex justify-between text-[11px] mb-0.5">
                        <span className="font-semibold text-[#344054]">{m.senderName}</span>
                        <span className="font-mono text-[#98A2B3]">
                          {new Date(m.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#1D2433]">{m.text}</p>
                    </div>
                  ))
                )
              )}
            </div>

            {/* Export Action Row */}
            <div className="pt-3 border-t border-[#EAECF0] flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCopySummary(activeSummary)}
                className="px-3.5 py-2 rounded-xl border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#344054] inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                onClick={() => handleExport(activeSummary, 'txt')}
                className="px-3.5 py-2 rounded-xl border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#1D2433] inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                Export .txt
              </button>
              <button
                type="button"
                onClick={() => handleExport(activeSummary, 'md')}
                className="px-4 py-2 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Export .md
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
