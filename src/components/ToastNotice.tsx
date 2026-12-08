import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  ok: boolean;
  message: string;
}

interface ToastNoticeProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const ToastNotice: React.FC<ToastNoticeProps> = ({
  toast,
  onDismiss,
}) => {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100vw-2.5rem)] bg-white border border-[#D4DCD6] shadow-lg rounded-lg p-4 flex items-start gap-3 transition-all duration-200"
    >
      {toast.ok ? (
        <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
      ) : (
        <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-neutral-900">
          {toast.ok ? 'Action Completed' : 'Library Policy Notice'}
        </p>
        <p className="text-sm text-neutral-700 mt-0.5 leading-snug">
          {toast.message}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 text-neutral-400 hover:text-neutral-700 rounded transition-colors shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
