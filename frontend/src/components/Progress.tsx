import { money } from "@/lib/labels";

export default function Progress({ collected, target }: { collected: number; target: number }) {
  const percent = target > 0 ? Math.min(100, Math.floor((collected / target) * 100)) : 0;
  return (
    <div>
      <p>
        <strong className="text-green">جُمع {money(collected)}</strong> من {money(target)} ({percent}%)
      </p>
      <div aria-hidden className="mt-1 h-3 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-green" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
