import Link from "next/link";
import type { ComponentProps } from "react";

const looks = {
  main: "bg-blue text-white border-blue hover:bg-blue-dark hover:border-blue-dark",
  line: "bg-white text-navy border-navy hover:bg-soft",
  danger: "bg-white text-red border-red hover:bg-red-soft",
};
const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border-2 px-6 py-2 text-center font-semibold no-underline disabled:opacity-60";

type Look = keyof typeof looks;

export default function Button({
  look = "main",
  busy = false,
  busyText = "لحظة من فضلك",
  className = "",
  children,
  ...props
}: ComponentProps<"button"> & { look?: Look; busy?: boolean; busyText?: string }) {
  return (
    <button
      type="button"
      {...props}
      disabled={busy || props.disabled}
      aria-busy={busy || undefined}
      className={`${base} ${looks[look]} ${className}`}
    >
      {busy ? busyText : children}
    </button>
  );
}

export function ButtonLink({
  look = "main",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { look?: Look }) {
  return <Link {...props} className={`${base} ${looks[look]} ${className}`} />;
}
