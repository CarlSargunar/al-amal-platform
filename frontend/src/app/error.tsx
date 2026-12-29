"use client";

import { Main } from "@/components/Header";
import { Failed } from "@/components/States";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Main narrow>
      <Failed message="حدث خطأ غير متوقع في هذه الصفحة." onRetry={reset} />
    </Main>
  );
}
