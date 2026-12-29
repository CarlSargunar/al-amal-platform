"use client";

import SignOutButton from "@/app/components/SignOutButton";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div dir="rtl" className="fixed top-4 left-4 z-20">
        <SignOutButton />
      </div>
      {children}
    </>
  );
}
