import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BlueDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  showCloseButton?: boolean;
}

export const BlueDialog: React.FC<BlueDialogProps> = ({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-[360px]',
  showCloseButton = true,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} overflow-hidden rounded-xl bg-[#1E1E1E] text-white shadow-2xl border border-white/10 animate-pop`}
      >
        <div className="flex items-center justify-between bg-[#2196F3] px-5 py-3.5 text-white">
          <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="p-5 max-h-[75dvh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
