'use client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BookingForm } from './BookingForm';
export function BookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent className="max-w-xl rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Make time for yourself.</DialogTitle>
          <DialogDescription>
            Choose an available session and tell us what’s on your mind.
          </DialogDescription>
        </DialogHeader>
        {open && <BookingForm onComplete={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
