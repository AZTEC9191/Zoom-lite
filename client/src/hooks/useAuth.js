import { useState, useCallback, useEffect } from 'react';
import { formatMeetingId } from '../types/constants';

const STORAGE_KEY = 'zoom_lite_user_v1';

function generatePersonalMeetingId(seed = '') {
  if (!seed) return '3624678959';
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const p1 = 200 + (hash % 799);
  const p2 = 100 + ((hash >> 8) % 899);
  const p3 = 1000 + ((hash >> 16) % 8999);
  return `${p1}${p2}${p3}`;
}

function deriveDisplayName(email = '') {
  const local = email.split('@')[0] || 'Zoom User';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function useAuth() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

  const signIn = useCallback(({ email, name, provider = 'Email' }) => {
    const cleanEmail = (email || '').trim() || `guest-${Math.floor(Math.random() * 999)}@zoomlite.local`;
    const cleanName = (name || '').trim() || deriveDisplayName(cleanEmail);
    const pmi = generatePersonalMeetingId(cleanEmail);

    const profile = {
      name: cleanName,
      email: cleanEmail,
      provider,
      plan: 'Workplace Basic',
      personalMeetingId: pmi,
      formattedPmi: formatMeetingId(pmi),
      isGuest: provider === 'Guest',
      signedInAt: Date.now(),
    };
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
  }, []);

  const updateName = useCallback((nextName) => {
    setUser((prev) => (prev ? { ...prev, name: nextName.trim() || prev.name } : prev));
  }, []);

  return {
    user,
    isAuthenticated: Boolean(user),
    signIn,
    signOut,
    updateName,
  };
}
