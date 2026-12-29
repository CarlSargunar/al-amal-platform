"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { endSession } from "@/lib/session";
import { toast } from "./Toast";

const linkStyle = "inline-flex min-h-11 items-center whitespace-nowrap";

export function SignOut() {
  const router = useRouter();
  const signOut = () =>
    endSession()
      .then(() => router.replace("/login"))
      .catch(() => toast("تعذر تسجيل الخروج. تحقق من الاتصال وحاول مرة أخرى."));
  return (
    <button type="button" onClick={signOut} className={linkStyle}>
      تسجيل الخروج
    </button>
  );
}

export default function Header({
  links = [],
  children,
}: {
  links?: { href: string; text: string }[];
  children?: React.ReactNode;
}) {
  const path = usePathname();
  return (
    <header className="mx-auto max-w-6xl px-5 sm:px-8">
      <div className="flex items-center justify-between gap-4 py-3 md:py-5">
        <Link href="/" className="inline-flex min-h-11 items-center text-[1.375rem] font-semibold md:text-2xl">
          منصة الأمل
        </Link>
        {children}
      </div>
      {links.length > 0 && (
        <nav aria-label="الصفحات" className="border-b border-line">
          <ul className="flex flex-wrap gap-x-6">
            {links.map(({ href, text }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  className={`${linkStyle} border-b-4 border-transparent aria-[current]:border-blue aria-[current]:font-semibold`}
                >
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

export const Main = ({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) => (
  <main id="main" className={`mx-auto px-5 py-6 sm:px-8 md:py-10 ${narrow ? "max-w-xl" : "max-w-6xl"}`}>
    {children}
  </main>
);
