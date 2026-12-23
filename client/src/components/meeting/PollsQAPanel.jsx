import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ThumbsUp,
  CheckCircle2,
  Lock,
  Unlock,
  BarChart3,
  HelpCircle,
} from 'lucide-react';

/**
 * SCD Custom Feature #1: Live In-Meeting Polls & Q&A Tab.
 * Anyone can create a quick 2–4 option poll or drop a question that updates live.
 */
export function PollsQAPanel({
  polls,
  questions,
  localSocketId,
  isHost,
  onCreatePoll,
  onVotePoll,
  onTogglePoll,
  onDeletePoll,
  onAskQuestion,
  onUpvoteQuestion,
  onMarkAnswered,
  notify,
}) {
  const [subTab, setSubTab] = useState('polls'); // 'polls' | 'qa'
  const [showPollForm, setShowPollForm] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [qaText, setQaText] = useState('');

  const addOption = () => {
    if (pollOptions.length < 4) {
      setPollOptions((prev) => [...prev, '']);
    }
  };

  const removeOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    const cleaned = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || cleaned.length < 2) {
      notify?.('Enter a poll question and at least 2 options.', 'error');
      return;
    }
    const res = await onCreatePoll(pollQuestion.trim(), cleaned);
    if (res?.ok) {
      setPollQuestion('');
      setPollOptions(['', '']);
      setShowPollForm(false);
      notify?.('Live poll launched!', 'success');
    } else {
      notify?.(res?.error || 'Could not create poll.', 'error');
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!qaText.trim()) return;
    const res = await onAskQuestion(qaText.trim());
    if (res?.ok) {
      setQaText('');
    }
  };

  const sortedQuestions = [...questions].sort((a, b) => {
    if (a.isAnswered !== b.isAnswered) return a.isAnswered ? 1 : -1;
    return b.upvotes.length - a.upvotes.length;
  });

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tabs */}
      <div className="p-2.5 border-b border-[#EEF1F5] bg-[#FAFBFD]">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#E9EDF2]">
          <button
            type="button"
            onClick={() => setSubTab('polls')}
            className={`py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
              subTab === 'polls'
                ? 'bg-white text-[#0B5CFF] shadow-sm'
                : 'text-[#475467] hover:text-[#1D2433]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Polls ({polls.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('qa')}
            className={`py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
              subTab === 'qa'
                ? 'bg-white text-[#0B5CFF] shadow-sm'
                : 'text-[#475467] hover:text-[#1D2433]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Q&amp;A ({questions.length})
          </button>
        </div>
      </div>

      {/* Body */}
      {subTab === 'polls' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {!showPollForm ? (
            <button
              type="button"
              onClick={() => setShowPollForm(true)}
              className="w-full py-2 px-3 rounded-xl border border-dashed border-[#0B5CFF]/50 text-[#0B5CFF] hover:bg-blue-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Quick Poll (2–4 Options)
            </button>
          ) : (
            <form
              onSubmit={handleCreatePoll}
              className="p-3 rounded-xl border border-[#D0D5DD] bg-[#F8FAFC] space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1D2433]">New Quick Poll</span>
                <button
                  type="button"
                  onClick={() => setShowPollForm(false)}
                  className="text-xs text-[#667085] hover:text-[#1D2433]"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Ask a question..."
                required
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#D0D5DD] focus:border-[#0B5CFF] text-xs focus:outline-none"
              />
              <div className="space-y-1.5">
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item)),
                        )
                      }
                      placeholder={`Option ${idx + 1}`}
                      required
                      className="flex-1 h-8 px-2.5 rounded-lg bg-white border border-[#D0D5DD] focus:border-[#0B5CFF] text-xs focus:outline-none"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        className="p-1.5 text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                {pollOptions.length < 4 ? (
                  <button
                    type="button"
                    onClick={addOption}
                    className="text-[11.5px] font-medium text-[#0B5CFF] hover:underline"
                  >
                    + Add option
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold"
                >
                  Launch Poll
                </button>
              </div>
            </form>
          )}

          {polls.length === 0 && !showPollForm && (
            <p className="text-center text-xs text-[#667085] pt-8">
              No polls launched yet. Create one to gather live feedback!
            </p>
          )}

          {polls.map((poll) => {
            const totalVotes = poll.options.reduce((sum, o) => sum + o.votes.length, 0);
            const canManage = isHost || poll.createdBySocketId === localSocketId;

            return (
              <div
                key={poll.id}
                className="p-3.5 rounded-xl border border-[#EAECF0] bg-white shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[#1D2433] leading-snug">
                      {poll.question}
                    </p>
                    <p className="text-[10.5px] text-[#667085] mt-0.5">
                      by {poll.createdBy} • {totalVotes} vote{totalVotes === 1 ? '' : 's'}
                      {!poll.isOpen && ' • Closed'}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePoll(poll.id, !poll.isOpen)}
                        className="p-1 rounded hover:bg-gray-100 text-[#667085]"
                        title={poll.isOpen ? 'Close poll' : 'Reopen poll'}
                      >
                        {poll.isOpen ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePoll(poll.id)}
                        className="p-1 rounded hover:bg-red-50 text-red-500"
                        title="Delete poll"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  {poll.options.map((opt) => {
                    const count = opt.votes.length;
                    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                    const voted = opt.votes.includes(localSocketId);

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!poll.isOpen}
                        onClick={() => onVotePoll(poll.id, opt.id)}
                        className={`relative w-full text-left px-3 py-2 rounded-lg border overflow-hidden transition-colors disabled:cursor-default ${
                          voted
                            ? 'border-[#0B5CFF] bg-blue-50/40'
                            : 'border-[#E4E7EC] hover:border-[#0B5CFF]/50'
                        }`}
                      >
                        <span
                          className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                            voted ? 'bg-[#0B5CFF]/15' : 'bg-gray-100'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative flex items-center justify-between gap-2 text-xs">
                          <span className={`font-medium ${voted ? 'text-[#0B5CFF]' : 'text-[#1D2433]'}`}>
                            {opt.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#475467] tabular-nums">
                            {count} ({pct}%)
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {sortedQuestions.length === 0 ? (
              <p className="text-center text-xs text-[#667085] pt-8">
                No questions yet. Drop a question below!
              </p>
            ) : (
              sortedQuestions.map((q) => {
                const upvoted = q.upvotes.includes(localSocketId);
                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-xl border transition-colors ${
                      q.isAnswered
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-white border-[#EAECF0]'
                    }`}
                  >
                    <p className="text-[13px] text-[#1D2433] leading-snug">{q.text}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[11px] text-[#667085]">
                        {q.authorName}
                        {q.isAnswered && (
                          <span className="ml-1.5 text-emerald-700 font-semibold">• Answered</span>
                        )}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpvoteQuestion(q.id)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors ${
                            upvoted
                              ? 'bg-blue-50 border-[#0B5CFF] text-[#0B5CFF]'
                              : 'border-[#E4E7EC] text-[#475467] hover:bg-gray-50'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          {q.upvotes.length}
                        </button>
                        {isHost && (
                          <button
                            type="button"
                            onClick={() => onMarkAnswered(q.id, !q.isAnswered)}
                            className={`p-1 rounded-md transition-colors ${
                              q.isAnswered
                                ? 'text-emerald-600 bg-emerald-100'
                                : 'text-[#667085] hover:bg-gray-100'
                            }`}
                            title={q.isAnswered ? 'Mark unanswered' : 'Mark answered'}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleAsk}
            className="p-3 border-t border-[#EEF1F5] bg-[#FAFBFD] flex gap-2"
          >
            <input
              type="text"
              value={qaText}
              onChange={(e) => setQaText(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 h-9 px-3 rounded-xl bg-white border border-[#D0D5DD] focus:border-[#0B5CFF] text-xs focus:outline-none"
            />
            <button
              type="submit"
              disabled={!qaText.trim()}
              className="px-3.5 h-9 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] disabled:opacity-40 text-white text-xs font-semibold"
            >
              Ask
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
