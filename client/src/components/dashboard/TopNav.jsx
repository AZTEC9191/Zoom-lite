import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Menu } from 'lucide-react';
import { ZoomLogo } from '../common/ZoomLogo';
import { Avatar } from '../common/Avatar';
import { ProfileDropdown } from './ProfileDropdown';

export function TopNav({
  user,
  onOpenHost,
  onOpenJoin,
  onOpenSchedule,
  onSignOut,
  onOpenSettings,
  onOpenTestAV,
  onToggleMobileMenu,
  notify,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="h-[60px] px-4 lg:px-6 bg-white border-b border-[#E9EDF2] flex items-center justify-between shrink-0 sticky top-0 z-30">
      {/* Left */}
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 text-[#475467]"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <ZoomLogo size="md" />
        <nav className="hidden md:flex items-center gap-6 text-[13.5px] font-medium text-[#475467]">
          {['Products', 'Solutions', 'Resources', 'Plans & Pricing'].map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => notify?.(`Viewing ${label} (Zoom Lite preview).`, 'info')}
              className="hover:text-[#0B5CFF] transition-colors"
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Right */}
      <div className="flex items-center gap-4 lg:gap-5 text-[13.5px] font-semibold text-[#344054]">
        <button
          type="button"
          onClick={onOpenSchedule}
          className="hidden sm:inline hover:text-[#0B5CFF] transition-colors"
        >
          Schedule
        </button>
        <button
          type="button"
          onClick={onOpenJoin}
          className="hover:text-[#0B5CFF] transition-colors"
        >
          Join
        </button>
        <button
          type="button"
          onClick={onOpenHost}
          className="inline-flex items-center gap-1 hover:text-[#0B5CFF] transition-colors"
        >
          Host <ChevronDown className="w-3.5 h-3.5 opacity-70" />
        </button>
        <button
          type="button"
          onClick={onOpenHost}
          className="hidden sm:inline-flex items-center gap-1 hover:text-[#0B5CFF] transition-colors"
        >
          Web App <ChevronDown className="w-3.5 h-3.5 opacity-70" />
        </button>

        {/* Avatar trigger + ProfileDropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`rounded-full p-0.5 transition ring-2 ${
              menuOpen ? 'ring-[#0B5CFF]' : 'ring-transparent hover:ring-blue-200'
            }`}
            aria-label="Open account menu"
          >
            <Avatar name={user?.name || 'User'} size="sm" rounded="full" />
          </button>

          {menuOpen && (
            <ProfileDropdown
              user={user}
              onClose={() => setMenuOpen(false)}
              onSignOut={onSignOut}
              onOpenSettings={onOpenSettings}
              onOpenTestAV={onOpenTestAV}
              notify={notify}
            />
          )}
        </div>
      </div>
    </header>
  );
}
