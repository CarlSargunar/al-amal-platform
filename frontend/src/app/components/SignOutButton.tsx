"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { endSession } from "@/lib/session";

export default function SignOutButton() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  const signOut = () => {
    setFailed(false);
    endSession()
      .then(() => router.replace("/pages/auth/login"))
      .catch(() => setFailed(true));
  };

  return (
    <>
      <button
        type="button"
        onClick={signOut}
        className="min-h-11 px-4 rounded-lg border border-[#D0D7E2] bg-white text-[#1A2954]"
      >
        تسجيل الخروج
      </button>
      {failed && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          تعذر تسجيل الخروج. تحقق من الاتصال وحاول مرة أخرى.
        </p>
      )}
    </>
  );
}
