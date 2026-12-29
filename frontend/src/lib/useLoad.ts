"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, errorText, get } from "./api";

// Loads data for a signed-in page. reload() fetches again without a page reload,
// and keeps showing the old data meanwhile.
export function useLoad<T>(path: string | null) {
  const router = useRouter();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const reload = useCallback(async () => {
    if (!path) return;
    setError(null);
    try {
      setData(await get<T>(path));
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      // Not signed in, or signed in as someone else.
      if (status === 401 || status === 403) router.replace("/login");
      else if (status === 404) setMissing(true);
      else setError(errorText(err));
    }
  }, [path, router]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, missing, reload };
}
