"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { Input } from "@/components/Field";
import { errorText, post } from "@/lib/api";
import { rememberRole, startSession, type SignedIn } from "@/lib/session";

const RESEND_SECONDS = 60;
// People often type digits with an Arabic keyboard.
const digits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "")
    .slice(0, 6);

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const checking = useRef(false);

  useEffect(() => {
    rememberRole(new URLSearchParams(window.location.search).get("as"));
  }, []);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const requestCode = async () => {
    const username = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(username)) {
      setError("اكتب بريدك الإلكتروني كاملاً، مثل name@example.com");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await post("/api/otp/request", { username });
      setCode("");
      setStep("code");
      setWait(RESEND_SECONDS);
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  const check = useCallback(
    async (value: string) => {
      // The code works once, so a second click must not send it again.
      if (checking.current) return;
      if (value.length < 6) {
        setError("الرمز مكوّن من 6 أرقام");
        return;
      }
      checking.current = true;
      setBusy(true);
      setError(undefined);
      try {
        const user = await post<SignedIn>("/api/otp/verify", { username: email.trim(), code: value });
        router.replace(await startSession(user));
        return; // stay busy until the next page opens
      } catch (err) {
        setError(errorText(err));
      }
      checking.current = false;
      setBusy(false);
    },
    [email, router]
  );

  if (step === "email")
    return (
      <form
        key="email"
        noValidate
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          requestCode();
        }}
      >
        <div>
          <h1 className="text-3xl">تسجيل الدخول</h1>
          <p className="mt-1">نرسل لك رمزاً إلى بريدك، بدون كلمة مرور. إن لم يكن لديك حساب فسننشئه لك.</p>
        </div>
        <Input
          label="البريد الإلكتروني"
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Button type="submit" busy={busy} busyText="جارٍ الإرسال" className="w-full">
          أرسل الرمز
        </Button>
      </form>
    );

  return (
    // A key of its own, so the code box is a new box and takes the focus.
    <form
      key="code"
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        check(code);
      }}
    >
      <div>
        <h1 className="text-3xl">اكتب الرمز</h1>
        <p className="mt-1">
          أرسلنا رمزاً من 6 أرقام إلى <bdi className="font-semibold">{email.trim()}</bdi>. يعمل لمدة 3 دقائق. ويمكنك بدلاً
          منه فتح الرابط الموجود في الرسالة خلال 15 دقيقة.
        </p>
      </div>
      <Input
        label="الرمز"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        dir="ltr"
        className="text-center text-3xl tracking-[0.4em]"
        value={code}
        onChange={(e) => {
          const value = digits(e.target.value);
          setCode(value);
          setError(undefined);
          if (value.length === 6) check(value);
        }}
        error={error}
      />
      <Button type="submit" busy={busy} busyText="جارٍ التحقق" className="w-full">
        دخول
      </Button>
      <div className="flex flex-col gap-1">
        <p>لم تصلك الرسالة؟ انظر في مجلد الرسائل غير المرغوبة أولاً.</p>
        {wait > 0 ? (
          <p className="flex min-h-11 items-center text-mute">يمكنك طلب رمز جديد بعد {wait} ثانية</p>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={requestCode}
            className="min-h-11 self-start font-semibold text-blue underline"
          >
            أرسل رمزاً جديداً
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setStep("email");
            setError(undefined);
          }}
          className="min-h-11 self-start text-blue underline"
        >
          تغيير البريد الإلكتروني
        </button>
      </div>
    </form>
  );
}
