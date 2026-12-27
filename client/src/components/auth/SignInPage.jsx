import React, { useState } from 'react';
import { ChevronDown, KeyRound, Video, ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { ZoomLogo } from '../common/ZoomLogo';
import { PromoBanner } from './PromoBanner';
import { Modal } from '../common/Modal';
import { api } from '../../services/api';

const SSO_PROVIDERS = [
  {
    id: 'SSO',
    label: 'SSO',
    icon: <KeyRound className="w-5 h-5 text-[#1D1D1F]" />,
  },
  {
    id: 'Apple',
    label: 'Apple',
    icon: (
      <svg className="w-5 h-5 fill-current text-black" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M16.36 1.43c0 1.14-.49 2.27-1.17 3.08-.73.87-1.93 1.54-2.99 1.46-.12-1.11.43-2.29 1.1-3.01.76-.81 2.02-1.43 3.06-1.53zM20.5 17.16c-.57 1.32-.85 1.91-1.59 3.08-1.03 1.62-2.49 3.63-4.29 3.65-1.6.02-2.01-1.04-4.18-1.03-2.17.01-2.62 1.05-4.22 1.03-1.8-.02-3.18-1.84-4.21-3.45C-.88 15.93-.14 10.63 2.54 8.07c1.38-1.32 3.16-2.09 4.86-2.09 1.81 0 2.95 1.05 4.45 1.05 1.45 0 2.34-1.05 4.44-1.05 1.52 0 3.13.83 4.28 2.26-3.76 2.06-3.15 7.42.93 8.92z" />
      </svg>
    ),
  },
  {
    id: 'Google',
    label: 'Google',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.68 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5 12 5z" />
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.16-1.99 3.71-4.92 3.71-8.7z" />
        <path fill="#FBBC05" d="M5.84 14.09A6.97 6.97 0 0 1 5.47 12c0-.73.13-1.43.36-2.09L2.18 7.07A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.71-2.88c-.98.66-2.23 1.06-3.57 1.06-2.86 0-5.29-2.31-6.16-5.43L2.18 15.93C3.99 19.53 7.7 23 12 23z" />
      </svg>
    ),
  },
  {
    id: 'Facebook',
    label: 'Facebook',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#1877F2"
          d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.32l-.53 3.49h-2.79V24C19.61 23.09 24 18.1 24 12.07z"
        />
      </svg>
    ),
  },
  {
    id: 'Microsoft',
    label: 'Microsoft',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="1" y="1" width="10" height="10" fill="#F25022" />
        <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
        <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
        <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
      </svg>
    ),
  },
];

export function SignInPage({ onSignIn, onQuickJoinMeeting, notify }) {
  const [step, setStep] = useState('email'); // 'email' | 'password'
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('Email');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Quick Guest Join modal
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestMeetingId, setGuestMeetingId] = useState('');
  const [guestPasscode, setGuestPasscode] = useState('');
  const [guestName, setGuestName] = useState('');

  const handleNext = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email, Zoom Mail, or phone number.');
      return;
    }
    setError('');
    if (step === 'email') {
      const guessedName = email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim();
      if (!displayName) setDisplayName(guessedName);
      setSelectedProvider('Email');
      setStep('password');
      return;
    }

    if (!password) {
      setError('Please enter the demo access password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.login({
        email: email.trim(),
        name: displayName.trim() || email.split('@')[0],
        password,
        provider: selectedProvider,
      });
      onSignIn(res.user);
    } catch (err) {
      setError(err.message || 'Incorrect demo password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProviderSignIn = (providerId) => {
    const cleanEmail = email.trim() || `member@${providerId.toLowerCase()}.zoomlite.app`;
    const cleanName =
      displayName.trim() || (providerId === 'SSO' ? 'SSO Member' : `${providerId} User`);
    setEmail(cleanEmail);
    setDisplayName(cleanName);
    setSelectedProvider(providerId);
    setError('');
    setStep('password');
    notify?.(`Enter the demo password to continue with ${providerId}.`, 'info');
  };

  const handleGuestJoinSubmit = (e) => {
    e.preventDefault();
    if (!guestMeetingId.trim() || !guestName.trim()) return;
    onQuickJoinMeeting({
      meetingId: guestMeetingId.trim(),
      passcode: guestPasscode.trim(),
      name: guestName.trim(),
    });
    setShowGuestModal(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top Bar matching Screenshot 1 */}
      <header className="h-[64px] px-7 flex items-center justify-between border-b border-[#E9EDF2] bg-white shrink-0">
        <a href="#top" className="inline-flex items-center" onClick={(e) => e.preventDefault()}>
          <ZoomLogo size="lg" />
        </a>

        <nav className="flex items-center gap-6 text-[13px] text-[#232333]">
          <button
            type="button"
            onClick={() => setShowGuestModal(true)}
            className="inline-flex items-center gap-1.5 text-[#0B5CFF] hover:underline font-medium"
          >
            <Video className="w-4 h-4" />
            Join a Meeting
          </button>
          <span className="hidden sm:inline text-[#667085]">
            New to Zoom?{' '}
            <button
              type="button"
              onClick={() => {
                setStep('password');
                if (!email) setEmail('student@university.edu');
                if (!displayName) setDisplayName('Alex Rivera');
              }}
              className="text-[#0B5CFF] hover:underline font-medium"
            >
              Sign Up Free
            </button>
          </span>
          <button
            type="button"
            onClick={() => notify?.('Demo client: enter any email to continue.', 'info')}
            className="text-[#475467] hover:text-[#0B5CFF]"
          >
            Support
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[#475467] hover:text-[#232333]"
          >
            English <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </nav>
      </header>

      {/* Split Screen Main Area */}
      <main className="flex-1 flex flex-col lg:flex-row">
        {/* Left soft tinted column with PromoBanner */}
        <section className="hidden lg:flex lg:w-[44%] bg-[#F7F9FC] items-center justify-center p-10">
          <PromoBanner
            onCtaClick={() =>
              notify?.('Spot reserved! Sign in to launch your Zoom Lite workspace.', 'success')
            }
          />
        </section>

        {/* Right Sign-in Form column */}
        <section className="flex-1 bg-white flex flex-col items-center justify-between px-6 py-12 lg:py-16">
          <div className="flex-1 flex items-center justify-center w-full">
            <div className="w-full max-w-[360px]">
              <h1 className="text-[32px] font-bold text-[#1D2433] text-center mb-8 tracking-tight">
                {step === 'email' ? 'Sign in' : 'Enter your details'}
              </h1>

              <form onSubmit={handleNext} className="space-y-4">
                {step === 'email' ? (
                  <div>
                    <div className="relative">
                      <label
                        htmlFor="signin-email"
                        className="sr-only"
                      >
                        Enter email, Zoom Mail or phone number
                      </label>
                      <input
                        id="signin-email"
                        type="text"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="Enter email, Zoom Mail or phone number"
                        autoFocus
                        className="w-full h-[46px] px-4 rounded-[12px] border-[1.5px] border-[#0B5CFF] text-[14px] text-[#232333] placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 transition"
                      />
                    </div>
                    {error && <p className="text-xs text-red-600 mt-1.5 ml-1">{error}</p>}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => setStep('email')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5CFF] hover:underline mb-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {email}
                    </button>
                    <div>
                      <label className="block text-xs font-medium text-[#475467] mb-1">
                        Display Name (shown in meetings)
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Fahad Salman"
                        required
                        autoFocus
                        className="w-full h-[44px] px-4 rounded-[12px] border border-[#D0D5DD] focus:border-[#0B5CFF] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#475467] mb-1 flex items-center justify-between">
                        <span>Demo Access Password</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#0B5CFF] font-medium">
                          <Lock className="w-3 h-3" /> Protected
                        </span>
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder="Enter demo password"
                          required
                          autoFocus
                          className="w-full h-[44px] pl-4 pr-11 rounded-[12px] border border-[#D0D5DD] focus:border-[#0B5CFF] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2433]"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {error && <p className="text-xs text-red-600 mt-1.5 ml-1">{error}</p>}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-[44px] bg-[#0B5CFF] hover:bg-[#004EEB] disabled:opacity-60 text-white text-[15px] font-semibold rounded-[12px] transition-colors shadow-sm"
                >
                  {step === 'email' ? 'Next' : submitting ? 'Verifying...' : 'Sign in'}
                </button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3 my-6">
                <div className="h-px flex-1 bg-[#E4E7EC]" />
                <span className="text-[12px] text-[#667085] whitespace-nowrap">Or sign in with</span>
                <div className="h-px flex-1 bg-[#E4E7EC]" />
              </div>

              {/* 5 SSO Icon Buttons matching Screenshot 1 */}
              <div className="grid grid-cols-5 gap-2.5 text-center">
                {SSO_PROVIDERS.map((provider) => (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => handleProviderSignIn(provider.id)}
                    className="group flex flex-col items-center gap-1.5"
                    title={`Continue with ${provider.label}`}
                  >
                    <span className="w-[52px] h-[48px] rounded-[12px] border border-[#E4E7EC] bg-white group-hover:bg-[#F5F7FA] group-hover:border-[#CBD5E1] flex items-center justify-center transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
                      {provider.icon}
                    </span>
                    <span className="text-[11px] text-[#475467]">{provider.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom links matching Screenshot 1 */}
          <footer className="text-center space-y-4 mt-10">
            <div>
              <button
                type="button"
                onClick={() =>
                  notify?.('Enter any email address — no password required in Zoom Lite.', 'info')
                }
                className="text-[12.5px] text-[#0B5CFF] hover:underline"
              >
                Forgot email?
              </button>
            </div>
            <div className="flex items-center justify-center gap-4 text-[12.5px] text-[#0B5CFF]">
              <button type="button" onClick={() => setShowGuestModal(true)} className="hover:underline">
                Join as Guest
              </button>
              <button type="button" onClick={() => notify?.('Help docs are in README.md', 'info')} className="hover:underline">
                Help
              </button>
              <button type="button" className="hover:underline">Terms</button>
              <button type="button" className="hover:underline">Privacy</button>
            </div>
            <p className="text-[11.5px] text-[#667085] max-w-[300px] mx-auto leading-relaxed">
              Zoom Lite is protected by reCAPTCHA and the Google{' '}
              <span className="text-[#0B5CFF] cursor-pointer hover:underline">Privacy Policy</span> and{' '}
              <span className="text-[#0B5CFF] cursor-pointer hover:underline">Terms of Service</span> apply.
            </p>
          </footer>
        </section>
      </main>

      {/* Quick Join as Guest Modal */}
      <Modal
        isOpen={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        title="Join a Meeting"
      >
        <form onSubmit={handleGuestJoinSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#344054] mb-1">Meeting ID</label>
            <input
              type="text"
              value={guestMeetingId}
              onChange={(e) => setGuestMeetingId(e.target.value)}
              placeholder="e.g. 362 467 8959"
              required
              className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#344054] mb-1">Your Name</label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Enter your display name"
              required
              className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#344054] mb-1">
              Passcode <span className="text-xs font-normal text-[#667085]">(if required)</span>
            </label>
            <input
              type="text"
              value={guestPasscode}
              onChange={(e) => setGuestPasscode(e.target.value)}
              placeholder="Optional meeting passcode"
              className="w-full h-11 px-3.5 rounded-xl border border-[#D0D5DD] focus:border-[#0B5CFF] focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]/20 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowGuestModal(false)}
              className="px-4 py-2 text-sm font-medium text-[#344054] hover:bg-gray-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5CFF] hover:bg-[#004EEB] rounded-xl"
            >
              Join
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
