"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      dir="rtl"
      position="bottom-center"
      duration={6000}
      visibleToasts={1}
      containerAriaLabel="الإشعارات"
      // Under an open dialog, so a message never covers a form.
      style={{ fontFamily: "inherit", zIndex: 40 }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full justify-center rounded-lg bg-foreground px-5 py-3 text-center text-[1.0625rem] text-background",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
