import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as Slot from "radix-ui/slot"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center rounded-full px-3 py-0.5 text-base font-semibold whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-muted text-foreground",
        progress: "bg-muted text-primary",
        success: "bg-muted text-green",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
