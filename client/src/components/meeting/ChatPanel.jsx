import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatPanel({ messages, localSocketId, onSendMessage }) {
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Message stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-[#667085] px-4">
            <p className="text-sm font-medium text-[#344054]">No messages yet</p>
            <p className="text-xs mt-1">Say hi to everyone in the meeting!</p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div
                  key={msg.id}
                  className="text-center text-[11px] text-[#667085] py-0.5"
                >
                  {msg.text}
                </div>
              );
            }
            const isMine = msg.senderSocketId === localSocketId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-0.5 px-1">
                  <span className="text-[11px] font-semibold text-[#344054]">
                    {isMine ? 'You' : msg.senderName}
                  </span>
                  <span className="text-[10px] text-[#98A2B3]">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-[13px] leading-snug break-words ${
                    isMine
                      ? 'bg-[#0B5CFF] text-white rounded-tr-sm'
                      : 'bg-[#F2F4F7] text-[#1D2433] rounded-tl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[#EEF1F5] bg-[#FAFBFD]"
      >
        <div className="text-[11px] text-[#667085] mb-1.5">
          To: <span className="font-semibold text-[#0B5CFF] bg-blue-50 px-1.5 py-0.5 rounded">Everyone</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type message here..."
            className="flex-1 h-10 px-3 rounded-xl bg-white border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none text-sm"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="w-10 h-10 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
