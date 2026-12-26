'use client';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import type { ReactNode } from 'react';
export default function BottomSheet({
  open,
  onClose,
  children,
  title = 'More options',
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <SheetContent
        side="bottom"
        className="p-0 pt-8 mx-auto max-h-[85dvh] w-full max-w-2xl rounded-t-3xl pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">
          Choose an option, or close to return.
        </SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}
