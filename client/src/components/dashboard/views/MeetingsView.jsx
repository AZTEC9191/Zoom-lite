import React from 'react';
import { Video, PlusSquare, Calendar, Copy, Users, RefreshCw } from 'lucide-react';

export function MeetingsView({
  rooms,
  onRefresh,
  onHost,
  onJoin,
  onSchedule,
  onEnterRoom,
  notify,
}) {
  const copyInvite = (room) => {
    const link = `${window.location.origin}/?meeting=${room.id}`;
    navigator.clipboard?.writeText(
      `Join Zoom Lite: ${room.title}\nMeeting ID: ${room.formattedId}\nLink: ${link}`,
    );
    notify?.('Invite link copied!', 'success');
  };

  return (
    <div className="flex-1 bg-white overflow-y-auto px-6 lg:px-10 py-7">
      <div className="max-w-[1000px]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-[22px] font-bold text-[#1D2433]">Meetings</h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-[#475467]"
              title="Refresh list"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJoin}
              className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#1D2433] inline-flex items-center gap-1.5"
            >
              <PlusSquare className="w-3.5 h-3.5 text-[#0B5CFF]" /> Join
            </button>
            <button
              type="button"
              onClick={onSchedule}
              className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#1D2433] inline-flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-[#0B5CFF]" /> Schedule
            </button>
            <button
              type="button"
              onClick={onHost}
              className="px-4 py-2 rounded-lg bg-[#F26D21] hover:bg-[#DC5B12] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Video className="w-3.5 h-3.5" /> Host Meeting
            </button>
          </div>
        </div>

        <div className="border border-[#EAECF0] rounded-2xl overflow-hidden divide-y divide-[#F2F4F7]">
          {rooms.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Video className="w-8 h-8 text-[#CBD5E1] mx-auto" />
              <p className="text-sm font-semibold text-[#344054]">No active or scheduled meetings</p>
              <p className="text-xs text-[#667085]">
                Click <strong>Host Meeting</strong> or <strong>Schedule</strong> to create one.
              </p>
            </div>
          ) : (
            rooms.map((room) => (
              <div
                key={room.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FAFBFD]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[14.5px] font-semibold text-[#1D2433] truncate">
                      {room.title}
                    </h3>
                    {room.active && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                        <Users className="w-3 h-3" /> {room.participantCount} live
                      </span>
                    )}
                    {room.hasPasscode && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-medium">
                        Passcode
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#667085] mt-1 font-mono">
                    ID: {room.formattedId} • Host: {room.hostName}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyInvite(room)}
                    className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-xs font-medium text-[#344054] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Invite
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterRoom(room)}
                    className="px-4 py-1.5 rounded-lg bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-xs font-semibold"
                  >
                    Join
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
