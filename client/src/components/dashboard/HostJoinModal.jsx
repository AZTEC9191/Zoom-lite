import React, { useState, useEffect } from 'react';
import { Copy, Check, Video, Lock, Calendar } from 'lucide-react';
import { Modal } from '../common/Modal';
import { formatMeetingId, normalizeMeetingId } from '../../types/constants';

export function HostJoinModal({
  mode, // 'host' | 'join' | 'schedule' | null
  user,
  initialMeetingId = '',
  onClose,
  onCreateAndJoin,
  onJoinExisting,
  onSchedule,
}) {
  const [title, setTitle] = useState(`${user?.name || 'Host'}'s Zoom Lite Meeting`);
  const [meetingId, setMeetingId] = useState(initialMeetingId || '');
  const [passcode, setPasscode] = useState('');
  const [requirePasscode, setRequirePasscode] = useState(false);
  const [usePmi, setUsePmi] = useState(true);
  const [joinAudioMuted, setJoinAudioMuted] = useState(false);
  const [joinVideoMuted, setJoinVideoMuted] = useState(false);
  const [scheduledFor, setScheduledFor] = useState('');
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdInfo, setCreatedInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!mode) return;
    setError('');
    setCreatedInfo(null);
    setTitle(`${user?.name || 'Host'}'s Zoom Lite Meeting`);
    setMeetingId(initialMeetingId || '');
    setDisplayName(user?.name || '');
    setPasscode('');
    setRequirePasscode(false);
  }, [mode, initialMeetingId, user?.name]);

  if (!mode) return null;

  const titles = {
    host: 'Host a Meeting',
    join: 'Join Meeting',
    schedule: 'Schedule a Meeting',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'host') {
        await onCreateAndJoin({
          meetingId: usePmi ? user?.personalMeetingId : undefined,
          title: title.trim(),
          passcode: passcode.trim(),
          requirePasscode,
          isAudioMuted: joinAudioMuted,
          isVideoMuted: joinVideoMuted,
        });
      } else if (mode === 'join') {
        const cleanId = normalizeMeetingId(meetingId);
        if (cleanId.length < 6) {
          setError('Please enter a valid Meeting ID (at least 6 digits).');
          setLoading(false);
          return;
        }
        await onJoinExisting({
          meetingId: cleanId,
          passcode: passcode.trim(),
          name: displayName.trim() || user?.name || 'Guest',
          isAudioMuted: joinAudioMuted,
          isVideoMuted: joinVideoMuted,
        });
      } else if (mode === 'schedule') {
        const room = await onSchedule({
          title: title.trim(),
          passcode: passcode.trim(),
          requirePasscode,
          scheduledFor: scheduledFor || new Date(Date.now() + 3600000).toISOString(),
        });
        setCreatedInfo(room);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const copyInvite = () => {
    if (!createdInfo) return;
    const url = `${window.location.origin}/?meeting=${createdInfo.id}`;
    const text = `Join Zoom Lite Meeting: ${createdInfo.title}\nMeeting ID: ${createdInfo.formattedId}${createdInfo.passcode ? `\nPasscode: ${createdInfo.passcode}` : ''}\nLink: ${url}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal isOpen={Boolean(mode)} onClose={onClose} title={titles[mode]}>
      {createdInfo ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 space-y-1.5">
            <p className="text-sm font-semibold text-[#0B5CFF] flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> Meeting Scheduled
            </p>
            <p className="text-base font-semibold text-[#1D2433]">{createdInfo.title}</p>
            <p className="text-sm text-[#475467]">
              Meeting ID: <span className="font-mono font-semibold">{createdInfo.formattedId}</span>
            </p>
            {createdInfo.passcode && (
              <p className="text-sm text-[#475467]">
                Passcode: <span className="font-mono font-semibold">{createdInfo.passcode}</span>
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyInvite}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#D0D5DD] hover:bg-gray-50 text-sm font-medium"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Invite Copied!' : 'Copy Invitation'}
            </button>
            <button
              type="button"
              onClick={() =>
                onCreateAndJoin({
                  meetingId: createdInfo.id,
                  title: createdInfo.title,
                  passcode: createdInfo.passcode,
                  isAudioMuted: joinAudioMuted,
                  isVideoMuted: joinVideoMuted,
                })
              }
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B5CFF] hover:bg-[#004EEB] text-white text-sm font-semibold"
            >
              Start Now
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'join' && (
            <div>
              <label className="block text-sm font-medium text-[#344054] mb-1">
                Meeting Topic
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
              />
            </div>
          )}

          {mode === 'host' && (
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] border border-[#EAECF0] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#1D2433]">Use Personal Meeting ID</p>
                <p className="text-xs text-[#667085] font-mono">{user?.formattedPmi}</p>
              </div>
              <input
                type="checkbox"
                checked={usePmi}
                onChange={(e) => setUsePmi(e.target.checked)}
                className="w-4 h-4 accent-[#0B5CFF]"
              />
            </label>
          )}

          {mode === 'join' && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#344054] mb-1">
                  Meeting ID
                </label>
                <input
                  type="text"
                  value={meetingId}
                  onChange={(e) => setMeetingId(formatMeetingId(e.target.value))}
                  placeholder="362 467 8959"
                  required
                  autoFocus
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm font-mono tracking-wide"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#344054] mb-1">
                  Your Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
                />
              </div>
            </>
          )}

          {mode === 'schedule' && (
            <div>
              <label className="block text-sm font-medium text-[#344054] mb-1">
                Date & Time
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#344054] mb-1 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#667085]" />
              Passcode{' '}
              <span className="text-xs font-normal text-[#667085]">
                {mode === 'join' ? '(if required by host)' : '(optional)'}
              </span>
            </label>
            <input
              type="text"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={mode === 'join' ? 'Enter passcode' : 'Leave blank for open room'}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
            />
            {mode !== 'join' && !passcode && (
              <label className="flex items-center gap-2 mt-2 text-xs text-[#475467] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requirePasscode}
                  onChange={(e) => setRequirePasscode(e.target.checked)}
                  className="accent-[#0B5CFF]"
                />
                Auto-generate 6-character passcode
              </label>
            )}
          </div>

          {mode !== 'schedule' && (
            <div className="space-y-2 pt-1 text-sm text-[#344054]">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={joinAudioMuted}
                  onChange={(e) => setJoinAudioMuted(e.target.checked)}
                  className="w-4 h-4 accent-[#0B5CFF]"
                />
                Join with microphone muted
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={joinVideoMuted}
                  onChange={(e) => setJoinVideoMuted(e.target.checked)}
                  className="w-4 h-4 accent-[#0B5CFF]"
                />
                Turn off my video when joining
              </label>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#344054] hover:bg-gray-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2.5 text-sm font-semibold text-white rounded-xl inline-flex items-center gap-2 transition-colors disabled:opacity-60 ${
                mode === 'host'
                  ? 'bg-[#F26D21] hover:bg-[#DC5B12]'
                  : 'bg-[#0B5CFF] hover:bg-[#004EEB]'
              }`}
            >
              {mode === 'host' && <Video className="w-4 h-4" />}
              {loading
                ? 'Please wait...'
                : mode === 'host'
                  ? 'Start Meeting'
                  : mode === 'join'
                    ? 'Join Meeting'
                    : 'Schedule'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
