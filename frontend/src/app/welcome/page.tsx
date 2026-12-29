"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Header, { Main, SignOut } from "@/components/Header";
import { Alert } from "@/components/States";
import { ApiError, errorText } from "@/lib/api";
import { chooseRole, type Role } from "@/lib/session";

const roles: { role: Role; title: string; text: string }[] = [
  { role: "PATIENT", title: "أحتاج طرفاً صناعياً", text: "تسجّل طلبك وتتابع حالته." },
  { role: "DONOR", title: "أريد التبرع", text: "تختار حملة وتتبرع لها ببطاقتك." },
  { role: "ORGANIZATION", title: "أمثّل مؤسسة", text: "تستقبل المؤسسة طلبات المرضى بعد أن نراجع وثائقها." },
];

export default function WelcomePage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const choose = async (role: Role) => {
    setBusy(true);
    setError(undefined);
    try {
      router.push(await chooseRole(role));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <>
      <Header>
        <SignOut />
      </Header>
      <Main narrow>
        <h1 className="mb-6 text-3xl">كيف نساعدك؟</h1>
        {error && <Alert>{error}</Alert>}
        <ul className="border-t border-line">
          {roles.map(({ role, title, text }) => (
            <li key={role} className="border-b border-line">
              <button
                type="button"
                disabled={busy}
                onClick={() => choose(role)}
                className="block w-full px-2 py-5 text-start hover:bg-soft disabled:opacity-60"
              >
                <span className="block text-xl font-semibold text-blue">{title}</span>
                <span className="block">{text}</span>
              </button>
            </li>
          ))}
        </ul>
      </Main>
    </>
  );
}
