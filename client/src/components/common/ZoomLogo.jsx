import React from 'react';

export function ZoomLogo({ variant = 'blue', size = 'md', showLite = false, className = '' }) {
  const fill = variant === 'white' ? '#FFFFFF' : '#0B5CFF';
  const heights = {
    sm: 'h-[18px]',
    md: 'h-[22px]',
    lg: 'h-[28px]',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 select-none ${className}`}>
      <svg
        viewBox="0 0 112 25"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${heights[size] || heights.md} w-auto`}
        aria-label="Zoom"
      >
        <path
          d="M2.2 4.8C1.2 4.8 0.5 5.4 0.5 6.4C0.5 7.4 1.2 8 2.2 8H13.3L1.1 20.1C0.4 20.8 0.3 21.8 0.9 22.5C1.3 23 1.9 23.2 2.6 23.2H18.4C19.4 23.2 20.1 22.5 20.1 21.5C20.1 20.5 19.4 19.9 18.4 19.9H7.2L19.4 7.8C20.1 7.1 20.2 6.1 19.6 5.4C19.2 5 18.6 4.8 17.9 4.8H2.2ZM32.3 4.3C26.5 4.3 22 8.4 22 14C22 19.5 26.5 23.6 32.3 23.6C38.1 23.6 42.6 19.5 42.6 14C42.6 8.4 38.1 4.3 32.3 4.3ZM32.3 8.1C35.8 8.1 38.5 10.6 38.5 14C38.5 17.3 35.8 19.8 32.3 19.8C28.8 19.8 26.1 17.3 26.1 14C26.1 10.6 28.8 8.1 32.3 8.1ZM55.1 4.3C49.3 4.3 44.8 8.4 44.8 14C44.8 19.5 49.3 23.6 55.1 23.6C60.9 23.6 65.4 19.5 65.4 14C65.4 8.4 60.9 4.3 55.1 4.3ZM55.1 8.1C58.6 8.1 61.3 10.6 61.3 14C61.3 17.3 58.6 19.8 55.1 19.8C51.6 19.8 48.9 17.3 48.9 14C48.9 10.6 51.6 8.1 55.1 8.1ZM75.1 4.3C72.7 4.3 70.6 5.2 69.2 6.8C68.9 5.3 67.8 4.6 66.5 4.6C65.1 4.6 64.1 5.6 64.1 7.1V21.1C64.1 22.5 65.1 23.4 66.4 23.4C67.7 23.4 68.7 22.5 68.7 21.1V13.4C68.7 10.2 70.8 8.2 73.7 8.2C76.5 8.2 78.3 10.1 78.3 13.4V21.1C78.3 22.5 79.3 23.4 80.6 23.4C81.9 23.4 82.9 22.5 82.9 21.1V13.4C82.9 10.2 85 8.2 87.9 8.2C90.7 8.2 92.5 10.1 92.5 13.4V21.1C92.5 22.5 93.5 23.4 94.8 23.4C96.1 23.4 97.1 22.5 97.1 21.1V12.5C97.1 7.5 93.8 4.3 89.2 4.3C86.1 4.3 83.4 5.5 81.8 7.6C80.5 5.5 78.1 4.3 75.1 4.3Z"
          fill={fill}
        />
        <circle cx="104" cy="19.5" r="2.6" fill={fill} opacity={showLite ? '0.9' : '0'} />
      </svg>
      {showLite && (
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
            variant === 'white'
              ? 'bg-white/20 text-white'
              : 'bg-blue-50 text-[#0B5CFF] border border-blue-100'
          }`}
        >
          Lite
        </span>
      )}
    </span>
  );
}
