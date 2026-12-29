"use client";

import { useSyncExternalStore } from "react";

const subscribe = (update: () => void) => {
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  };
};

export default function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status">
      {!online && (
        <p className="bg-navy px-5 py-3 text-white">
          لا يوجد اتصال بالإنترنت. أبقِ هذه الصفحة مفتوحة حتى لا تفقد ما كتبته، وأكمل حين يعود الاتصال.
        </p>
      )}
    </div>
  );
}
