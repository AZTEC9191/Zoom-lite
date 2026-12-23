import React from 'react';
import { AVATAR_COLORS } from '../../types/constants';

function getColorClass(name = '') {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function getInitials(name = 'U') {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function Avatar({ name = 'User', size = 'md', rounded = 'full', className = '' }) {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
    '2xl': 'w-24 h-24 text-3xl',
  };

  const shape = rounded === 'square' ? 'rounded-xl' : 'rounded-full';
  const color = getColorClass(name);

  return (
    <div
      className={`${sizes[size] || sizes.md} ${shape} ${color} text-white font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
