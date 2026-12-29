import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { startSession } from '@/lib/session';
import { API_BASE } from '@/lib/api';

interface ErrorState {
  message: string;
  color: 'red' | 'green';
}

export const useMagicLink = (setError: React.Dispatch<React.SetStateAction<ErrorState | null>>) => {
  const router = useRouter();
  const sent = useRef(false);

  useEffect(() => {
    const urlToken = new URLSearchParams(window.location.search).get('token');
    // The link works once, and React runs effects twice in development.
    if (!urlToken || sent.current) return;
    sent.current = true;
    // Keeps the token out of the browser history.
    window.history.replaceState(null, '', window.location.pathname);

    const verifyMagicLink = async (token: string) => {
      try {
        const res = await fetch(
          `${API_BASE}/api/otp/magic-link`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
            credentials: 'include',
          }
        );

        const data = await res.json();

        if (res.status !== 200) {
          setError({
            message: data.message || 'الرابط غير صالح أو منتهي الصلاحية',
            color: 'red',
          });
          return;
        }

        router.push(await startSession(data));
      } catch {
        setError({ message: 'حدث خطأ في الاتصال بالسيرفر', color: 'red' });
      }
    };

    verifyMagicLink(urlToken);
  }, [router, setError]);
};
