import React from 'react';
import {
  User,
  Settings,
  FileText,
  HelpCircle,
  ChevronRight,
  Download,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';

/**
 * Pixel-faithful Zoom Profile Dropdown matching Screenshot 3.
 */
export function ProfileDropdown({ user, onClose, onSignOut, onOpenSettings, onOpenTestAV, notify }) {
  const handleItem = (action) => {
    onClose?.();
    action?.();
  };

  return (
    <div
      className="absolute right-0 top-[calc(100%+10px)] w-[300px] bg-white rounded-[18px] shadow-popover border border-[#E4E7EC] p-3 z-50"
      role="menu"
    >
      {/* Active User Profile Header Card with blue border highlight */}
      <div className="flex items-center gap-3 p-3 rounded-[14px] border-[1.5px] border-[#0B5CFF] bg-[#F2F7FF] mb-2">
        <Avatar name={user?.name || 'User'} size="md" rounded="full" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-[#1D2433] truncate uppercase">
            {user?.name || 'Guest User'}
          </p>
          <p className="text-[12.5px] text-[#667085] truncate">{user?.email}</p>
        </div>
      </div>

      {/* Menu items */}
      <div className="py-1 space-y-0.5 text-[14px] text-[#232333]">
        <button
          type="button"
          onClick={() => handleItem(onOpenSettings)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#F4F6FA] transition-colors text-left"
        >
          <User className="w-[18px] h-[18px] text-[#475467]" />
          <span>Profile</span>
        </button>

        <button
          type="button"
          onClick={() => handleItem(onOpenTestAV)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#F4F6FA] transition-colors text-left"
        >
          <Settings className="w-[18px] h-[18px] text-[#475467]" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={() =>
            handleItem(() => notify?.('Plan: Workplace Basic (Free Demo)', 'info'))
          }
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#F4F6FA] transition-colors text-left"
        >
          <FileText className="w-[18px] h-[18px] text-[#475467]" />
          <span>Plans and billing</span>
        </button>

        <button
          type="button"
          onClick={() =>
            handleItem(() =>
              notify?.('See README.md for local, LAN & cloud deployment steps.', 'info'),
            )
          }
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F4F6FA] transition-colors text-left"
        >
          <span className="flex items-center gap-3">
            <HelpCircle className="w-[18px] h-[18px] text-[#475467]" />
            <span>Help</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#98A2B3]" />
        </button>
      </div>

      <div className="h-px bg-[#EEF1F5] my-1.5 mx-2" />

      <div className="py-1 space-y-0.5 text-[14px] text-[#232333]">
        <button
          type="button"
          onClick={() => handleItem(onSignOut)}
          className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F4F6FA] transition-colors"
        >
          Add account
        </button>
        <button
          type="button"
          onClick={() => handleItem(onSignOut)}
          className="w-full text-left px-3 py-2 rounded-xl hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          Sign out
        </button>
      </div>

      {/* Promo box matching Screenshot 3 */}
      <div className="mt-2 rounded-[14px] bg-[#F2F6FF] p-3.5">
        <p className="text-[14px] font-semibold text-[#1D2433]">Get more from Zoom</p>
        <p className="text-[12.5px] text-[#475467] mt-1 leading-snug">
          Upgrade to Zoom Workplace Pro for unlimited meetings and more
        </p>
        <button
          type="button"
          onClick={() =>
            handleItem(() => notify?.('Zoom Lite is already free & unlimited for SCD demos!', 'success'))
          }
          className="mt-3 px-4 py-1.5 bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-[13px] font-semibold rounded-full transition-colors"
        >
          Upgrade now
        </button>
      </div>

      {/* Footer Download link */}
      <div className="pt-2.5 pb-1 text-center">
        <button
          type="button"
          onClick={() =>
            handleItem(() => notify?.('Web client runs directly in Chrome with zero installs!', 'info'))
          }
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0B5CFF] hover:underline"
        >
          <Download className="w-3.5 h-3.5" />
          Download the Zoom app
        </button>
      </div>
    </div>
  );
}
