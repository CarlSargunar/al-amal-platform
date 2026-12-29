"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

// The browser's own dialog: it keeps the focus inside, closes with Escape and
// returns the focus afterwards. Render it only while it is open.
export default function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-5 text-navy sm:m-auto sm:max-w-lg sm:rounded-2xl sm:p-8"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={id} className="text-2xl">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="-me-2 -mt-1 inline-flex min-h-11 items-center px-2 font-semibold text-blue underline"
        >
          إغلاق
        </button>
      </div>
      {children}
    </dialog>
  );
}
