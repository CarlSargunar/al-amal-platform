import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as Slot from "radix-ui/slot"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg border-2 border-transparent text-center font-semibold no-underline disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "border-primary bg-primary text-primary-foreground hover:border-blue-dark hover:bg-blue-dark",
        outline:
          "border-foreground bg-background hover:bg-muted aria-pressed:border-primary aria-pressed:bg-muted",
        ghost: "hover:bg-muted",
        destructive: "border-destructive bg-background text-destructive hover:bg-red-soft",
        link: "text-primary underline",
      },
      // Nothing under 44px high: people tap these on a phone.
      size: {
        default: "min-h-12 px-6 py-2",
        lg: "min-h-14 px-6 py-2 text-lg",
        icon: "size-12",
        text: "min-h-11 border-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
