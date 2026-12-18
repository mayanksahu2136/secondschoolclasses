'use client';

import { useEffect, useState } from 'react';

const TOKEN_KEY = 'ssc_admin_token';

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(TOKEN_KEY);
}

export function useAdminSession() {
  const [status, setStatus] = useState<'checking' | 'authed' | 'anon'>('checking');

  useEffect(() => {
    const token = getAdminToken();
    fetch('/api/admin-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'verify', token: token || undefined }),
    })
      .then((res) => {
        setStatus(res.ok ? 'authed' : 'anon');
        if (!res.ok) clearAdminToken();
      })
      .catch(() => setStatus('anon'));
  }, []);

  return status;
}
