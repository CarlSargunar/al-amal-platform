import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE } from '@/lib/api';
import { startSession } from '@/lib/session';
import sendOTP from '../utils/otp';
import { loginSchema, otpSchema } from '../validation/otp';

interface ErrorState {
  message: string;
  color: 'red' | 'green';
}

type StepType = 'email' | 'verify';

export const useOTP = (
  email: string,
  code: string[],
  setStep: React.Dispatch<React.SetStateAction<StepType>>,
  inputsRef: React.RefObject<(HTMLInputElement | null)[]>,
  setError: React.Dispatch<React.SetStateAction<ErrorState | null>>
) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const verifying = useRef(false);

  const handleSendOTP = async () => {
    setError(null);
    const validation = loginSchema.safeParse({ email });
    if (!validation.success) {
      setError({ message: validation.error.issues[0].message, color: 'red' });
      return;
    }
    setLoading(true);
    try {
      const { status, data } = await sendOTP(email);

      if (status !== 200) {
        setError({
          message: data.message || 'حدث خطأ في السيرفر',
          color: 'red',
        });
      } else {
        setStep('verify');
        setTimeout(() => inputsRef.current[0]?.focus(), 300);
        setError({
          message: 'تم إرسال رمز التحقق إلى بريدك الإلكتروني',
          color: 'green',
        });
      }
    } catch {
      setError({ message: 'حدث خطأ في الاتصال بالسيرفر', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = async () => {
    try {
      setLoading(true);
      setError(null);
      const { status, data } = await sendOTP(email);
      if (status !== 200) {
        setError({ message: data.message || 'فشل إرسال الكود', color: 'red' });
      } else {
        setError({ message: 'تم إرسال الرمز مجددًا', color: 'green' });
      }
    } catch {
      setError({ message: 'حدث خطأ في الاتصال بالسيرفر', color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    // The code works once. A second click must not send it again.
    if (verifying.current) return;
    const otp = code.join('');
    const validation = otpSchema.safeParse({ code: otp });
    if (!validation.success) {
      setError({ message: validation.error.issues[0].message, color: 'red' });
      return;
    }

    verifying.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, code: otp }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.message || 'الرمز غير صحيح أو منتهي الصلاحية', color: 'red' });
        return;
      }

      router.push(await startSession(data));
      setError({ message: 'تم تسجيل الدخول بنجاح', color: 'green' });
    } catch {
      setError({ message: 'حدث خطأ في الاتصال بالسيرفر', color: 'red' });
    } finally {
      verifying.current = false;
      setLoading(false);
    }
  };

  return { loading, handleSendOTP, handleVerify, resendOTP };
};
