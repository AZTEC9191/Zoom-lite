import React, { useState } from 'react';
import { Plus, Trash2, CheckSquare, Square } from 'lucide-react';

export function TasksView({ tasks, onAddTask, onToggleTask, onDeleteTask }) {
  const [text, setText] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'open' | 'done'

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddTask(text.trim(), 'Personal');
    setText('');
  };

  const visible = tasks.filter((t) => {
    if (filter === 'open') return !t.done;
    if (filter === 'done') return t.done;
    return true;
  });

  return (
    <div className="flex-1 bg-white overflow-y-auto px-6 lg:px-10 py-7">
      <div className="max-w-[820px]">
        <h1 className="text-[22px] font-bold text-[#1D2433] mb-1">Tasks</h1>
        <p className="text-[13px] text-[#667085] mb-5">
          Track personal to-dos or import action items directly from your <strong>Summaries</strong> transcripts.
        </p>

        <form onSubmit={handleSubmit} className="flex gap-2 mb-5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a new task or action item..."
            className="flex-1 h-10 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] text-sm focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 h-10 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Task
          </button>
        </form>

        <div className="flex gap-2 mb-4">
          {[
            { id: 'all', label: `All (${tasks.length})` },
            { id: 'open', label: `Open (${tasks.filter((t) => !t.done).length})` },
            { id: 'done', label: `Completed (${tasks.filter((t) => t.done).length})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                filter === f.id
                  ? 'bg-[#EAF2FF] text-[#0B5CFF]'
                  : 'bg-[#F4F6FA] text-[#475467] hover:bg-gray-200/70'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="border border-[#EAECF0] rounded-2xl divide-y divide-[#F2F4F7]">
          {visible.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#667085]">No tasks here yet.</p>
          ) : (
            visible.map((task) => (
              <div
                key={task.id}
                className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFBFD]"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0"
                >
                  {task.done ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-[#98A2B3] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-[13.5px] ${
                        task.done ? 'line-through text-[#98A2B3]' : 'text-[#1D2433]'
                      }`}
                    >
                      {task.text}
                    </p>
                    <p className="text-[11px] text-[#667085] mt-0.5">{task.source}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1.5 rounded-lg text-[#98A2B3] hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
