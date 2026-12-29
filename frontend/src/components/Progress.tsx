import { Progress as Bar } from "@/components/ui/progress";
import { money } from "@/lib/labels";

export default function Progress({ collected, target }: { collected: number; target: number }) {
  const percent = target > 0 ? Math.min(100, Math.floor((collected / target) * 100)) : 0;
  return (
    <div>
      <p>
        <strong className="text-green">جُمع {money(collected)}</strong> من {money(target)} ({percent}%)
      </p>
      {/* The sentence above already says it. */}
      <Bar aria-hidden value={percent} className="mt-1" />
    </div>
  );
}
