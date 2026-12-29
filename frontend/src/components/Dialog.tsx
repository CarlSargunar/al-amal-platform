"use client";

import { useEffect, useState, type ReactNode } from "react";
import Button from "@/components/Button";
import { Dialog as Root, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// The card box is Stripe's too, but it is inside the dialog.
const isBankWindow = (target: EventTarget | null) =>
  target instanceof HTMLIFrameElement &&
  target.name.startsWith("__privateStripe") &&
  !target.closest("[role=dialog]");

// While a dialog is open it takes the focus back from the rest of the page. The
// bank's confirmation window is opened by Stripe outside the dialog, and nobody
// could type in it, so the dialog must not hear about focus that goes there.
// globals.css lets it be tapped.
function useBankWindow() {
  useEffect(() => {
    const keep = (e: FocusEvent) => {
      if (isBankWindow(e.target) || isBankWindow(e.relatedTarget)) e.stopPropagation();
    };
    window.addEventListener("focusin", keep, true);
    window.addEventListener("focusout", keep, true);
    return () => {
      window.removeEventListener("focusin", keep, true);
      window.removeEventListener("focusout", keep, true);
    };
  }, []);
}

// Render it only while it is open.
export default function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useBankWindow();
  // The button that opened it takes the focus again afterwards.
  const [opener] = useState(() => document.activeElement);
  return (
    <Root open onOpenChange={(open) => !open && onClose()}>
      {/* A tap beside a half-filled form must not throw it away. */}
      <DialogContent
        aria-describedby={undefined}
        onInteractOutside={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (opener instanceof HTMLElement) opener.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogClose asChild>
            <Button look="link" className="-me-2 -mt-1 px-2">
              إغلاق
            </Button>
          </DialogClose>
        </DialogHeader>
        {children}
      </DialogContent>
    </Root>
  );
}
