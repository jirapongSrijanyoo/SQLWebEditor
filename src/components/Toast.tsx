'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastType, title?: string, duration?: number) => void;
  removeToast: (id: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', title?: string, duration: number = 3200) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const newToast: ToastItem = { id, type, title, message, duration };

      setToasts((prev) => [...prev.slice(-4), newToast]); // keep max 5 active toasts

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback(
    (message: string, title?: string) => showToast(message, 'success', title),
    [showToast]
  );
  const error = useCallback(
    (message: string, title?: string) => showToast(message, 'error', title),
    [showToast]
  );
  const warning = useCallback(
    (message: string, title?: string) => showToast(message, 'warning', title),
    [showToast]
  );
  const info = useCallback(
    (message: string, title?: string) => showToast(message, 'info', title),
    [showToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toasts,
        showToast,
        removeToast,
        success,
        error,
        warning,
        info,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

function ToastContainer({
  toasts,
  onRemove,
}: {
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none select-none">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onClose={() => onRemove(toast.id)} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const getBadgeStyle = () => {
    switch (toast.type) {
      case 'success':
        return {
          border: 'border-emerald-500/40',
          bg: 'bg-emerald-950/30',
          glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
          iconColor: 'text-emerald-400',
          accent: 'bg-emerald-500',
          Icon: CheckCircle2,
          defaultTitle: 'สำเร็จ',
        };
      case 'error':
        return {
          border: 'border-rose-500/40',
          bg: 'bg-rose-950/30',
          glow: 'shadow-[0_0_20px_rgba(244,63,94,0.15)]',
          iconColor: 'text-rose-400',
          accent: 'bg-rose-500',
          Icon: AlertCircle,
          defaultTitle: 'เกิดข้อผิดพลาด',
        };
      case 'warning':
        return {
          border: 'border-amber-500/40',
          bg: 'bg-amber-950/30',
          glow: 'shadow-[0_0_20px_rgba(245,158,11,0.15)]',
          iconColor: 'text-amber-400',
          accent: 'bg-amber-500',
          Icon: AlertTriangle,
          defaultTitle: 'แจ้งเตือน',
        };
      default:
        return {
          border: 'border-indigo-500/40',
          bg: 'bg-indigo-950/30',
          glow: 'shadow-[0_0_20px_rgba(99,102,241,0.15)]',
          iconColor: 'text-indigo-400',
          accent: 'bg-indigo-500',
          Icon: Info,
          defaultTitle: 'ข้อมูล',
        };
    }
  };

  const style = getBadgeStyle();
  const IconComponent = style.Icon;

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border ${style.border} ${style.bg} ${style.glow} bg-zinc-950/90 backdrop-blur-xl transition-all animate-in slide-in-from-top-3 duration-200 relative overflow-hidden`}
    >
      {/* Accent side bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${style.accent}`} />

      {/* Icon */}
      <div className={`mt-0.5 shrink-0 ${style.iconColor}`}>
        <IconComponent className="w-5 h-5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pr-2">
        <div className="text-xs font-bold text-zinc-100 mb-0.5 font-sans">
          {toast.title || style.defaultTitle}
        </div>
        <div className="text-xs text-zinc-300 font-sans leading-relaxed break-words">
          {toast.message}
        </div>
      </div>

      {/* Dismiss Button */}
      <button
        onClick={onClose}
        className="shrink-0 p-1 text-zinc-500 hover:text-zinc-200 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
        title="ปิดการแจ้งเตือน"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
