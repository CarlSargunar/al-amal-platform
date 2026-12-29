"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { Alert, Loading } from "@/components/States";
import { errorText, post } from "@/lib/api";
import { startSession, type SignedIn } from "@/lib/session";

export default function MagicLinkPage() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const sent = useRef(false);

  useEffect(() => {
    // The link works once, and React runs effects twice in development.
    if (sent.current) return;
    sent.current = true;
    const token = new URLSearchParams(window.location.search).get("token");
    // Keeps the token out of the browser history.
    window.history.replaceState(null, "", window.location.pathname);

    if (!token) {
      setError("هذا الرابط غير كامل. افتحه من الرسالة مرة أخرى.");
      return;
    }
    post<SignedIn>("/api/otp/magic-link", { token })
      .then(startSession)
      .then((page) => router.replace(page))
      .catch((err) => setError(errorText(err)));
  }, [router]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">{error ? "تعذر تسجيل الدخول" : "جارٍ تسجيل الدخول"}</h1>
      {error ? (
        <>
          <Alert>{error}</Alert>
          <ButtonLink href="/login">اطلب رمزاً جديداً</ButtonLink>
        </>
      ) : (
        <Loading rows={1} />
      )}
    </div>
  );
}
