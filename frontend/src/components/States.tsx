import type { ReactNode } from "react";
import Button from "./Button";

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">جارٍ التحميل</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className="h-16 animate-pulse rounded-lg bg-soft" />
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg bg-soft p-6">
      <p className="font-semibold">{title}</p>
      {children && <div className="text-mute">{children}</div>}
    </div>
  );
}

export function Failed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="space-y-4 rounded-lg bg-red-soft p-6">
      <p>{message}</p>
      <Button look="line" onClick={onRetry}>
        حاول مرة أخرى
      </Button>
    </div>
  );
}

export const Alert = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-lg bg-red-soft px-4 py-3 text-red">
    {children}
  </p>
);
