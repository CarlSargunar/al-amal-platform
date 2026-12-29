"use client";

import { useEffect, useState } from "react";

let show: (message: string) => void = () => {};

// For short confirmations only. Errors stay next to what caused them.
export const toast = (message: string) => show(message);

export default function Toaster() {
  const [item, setItem] = useState<{ message: string; id: number } | null>(null);

  useEffect(() => {
    show = (message) => setItem({ message, id: Date.now() });
    return () => {
      show = () => {};
    };
  }, []);

  useEffect(() => {
    if (!item) return;
    const timer = setTimeout(() => setItem(null), 6000);
    return () => clearTimeout(timer);
  }, [item]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
      {item && <p className="rounded-lg bg-navy px-5 py-3 text-white">{item.message}</p>}
    </div>
  );
}
