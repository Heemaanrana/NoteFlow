import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onRemove: (id: string) => void;
}

export default function Toast({ toasts, onRemove }: ToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast, onRemove }: { toast: ToastMessage; onRemove: (id: string) => void; key?: string }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onRemove(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur-md ${
        isSuccess
          ? 'bg-emerald-50/90 dark:bg-emerald-950/95 border-emerald-200/50 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-200'
          : isError
          ? 'bg-rose-50/90 dark:bg-rose-950/95 border-rose-200/50 dark:border-rose-800/50 text-rose-800 dark:text-rose-200'
          : 'bg-zinc-50/90 dark:bg-zinc-900/95 border-zinc-200/50 dark:border-zinc-800/50 text-zinc-800 dark:text-zinc-200'
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">
        {isSuccess ? (
          <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        ) : isError ? (
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
        ) : (
          <CheckCircle className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
        )}
      </div>
      <div className="flex-1 text-sm font-medium leading-normal">{toast.text}</div>
      <button
        onClick={() => onRemove(toast.id)}
        className="flex-shrink-0 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors p-0.5 rounded-md"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
