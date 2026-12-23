import React from 'react';
import { Subtitles, Mic } from 'lucide-react';

/**
 * High-contrast floating live English Closed Captions overlay
 * designed for deaf and hard-of-hearing participants.
 */
export function CaptionOverlay({ liveCaption, visible, isListening, isSupported, fontSize = 'md' }) {
  if (!visible) return null;

  const sizeClass =
    fontSize === 'lg'
      ? 'text-[18px] leading-snug'
      : fontSize === 'sm'
        ? 'text-[13px] leading-snug'
        : 'text-[15.5px] leading-snug';

  if (!liveCaption) {
    if (!isSupported && !isListening) return null;
    return (
      <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 max-w-xl w-full flex justify-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[11px] text-gray-300 shadow-sm">
          <Subtitles className="w-3.5 h-3.5 text-[#23D959]" />
          {isListening ? (
            <span className="inline-flex items-center gap-1.5">
              <Mic className="w-3 h-3 text-[#23D959] animate-pulse" />
              Live English captions listening...
            </span>
          ) : (
            <span>English captions ready — unmute mic to transcribe</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-4 max-w-3xl w-full flex justify-center"
      aria-live="polite"
      role="status"
    >
      <div className="bg-black/85 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-3 shadow-2xl text-white max-w-full">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#66B2FF]">
            {liveCaption.speakerName}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-gray-300 font-medium">
            EN
          </span>
          {!liveCaption.isFinal && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#23D959] animate-pulse" />
          )}
        </div>
        <p className={`${sizeClass} font-medium ${liveCaption.isFinal ? 'text-white' : 'text-gray-200 italic'}`}>
          {liveCaption.text}
        </p>
      </div>
    </div>
  );
}
