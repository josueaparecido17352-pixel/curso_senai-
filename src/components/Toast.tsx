import { CheckCircle2, Info, Radio, X } from 'lucide-react';

export interface ToastNotification {
  id: string;
  message: string;
  kind: 'sync' | 'info' | 'success';
}

interface ToastContainerProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-20 z-50 flex max-w-xs flex-col gap-2 sm:bottom-6 sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs font-medium text-slate-800 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
        >
          {toast.kind === 'sync' ? (
            <Radio className="h-4 w-4 shrink-0 text-emerald-500" />
          ) : toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-500" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-sky-500" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Fechar notificação"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
