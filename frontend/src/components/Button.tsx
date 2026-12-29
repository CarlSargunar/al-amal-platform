import Link from "next/link";
import type { ComponentProps } from "react";
import { Button as Base } from "@/components/ui/button";

const variants = { main: "default", line: "outline", danger: "destructive", link: "link" } as const;
type Look = keyof typeof variants;

const styleOf = (look: Look) => ({ variant: variants[look], size: look === "link" ? "text" : "default" }) as const;

// shadcn's button, with the waiting state that every form here needs.
export default function Button({
  look = "main",
  busy = false,
  busyText = "لحظة من فضلك",
  children,
  ...props
}: ComponentProps<"button"> & { look?: Look; busy?: boolean; busyText?: string }) {
  return (
    <Base type="button" {...styleOf(look)} {...props} disabled={busy || props.disabled} aria-busy={busy || undefined}>
      {busy ? busyText : children}
    </Base>
  );
}

export function ButtonLink({ look = "main", className, ...props }: ComponentProps<typeof Link> & { look?: Look }) {
  return (
    <Base asChild {...styleOf(look)} className={className}>
      <Link {...props} />
    </Base>
  );
}
