"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, X } from "lucide-react";

export type ToastType = "success" | "warning" | "danger";

export interface ToastData {
  id: number;
  type: ToastType;
  message: string;
}

const config: Record<ToastType, { icon: typeof CheckCircle2; bg: string; border: string; text: string; iconColor: string }> = {
  success: {
    icon: CheckCircle2,
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-emerald-800",
    iconColor: "text-emerald-500",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-800",
    iconColor: "text-amber-500",
  },
  danger: {
    icon: XCircle,
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-800",
    iconColor: "text-red-500",
  },
};

// ─── Global toast state ───

let toastId = 0;
let listeners: Array<(toasts: ToastData[]) => void> = [];
let toasts: ToastData[] = [];

function emit() {
  listeners.forEach((fn) => fn([...toasts]));
}

export function toast(type: ToastType, message: string) {
  toasts = [...toasts, { id: ++toastId, type, message }];
  emit();
}

export function removeToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

// ─── Single toast item ───

function ToastItem({ data, onClose }: { data: ToastData; onClose: () => void }) {
  const [visible, setVisible] = useState(false);

  const c = config[data.type];
  const Icon = c.icon;

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 shadow-lg transition-all duration-300 ${c.bg} ${c.border} ${
        visible ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
      }`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${c.iconColor}`} />
      <p className={`text-sm font-medium ${c.text}`}>{data.message}</p>
      <button
        onClick={() => { setVisible(false); setTimeout(onClose, 300); }}
        className={`ml-auto shrink-0 rounded p-0.5 ${c.text} opacity-60 hover:opacity-100 transition-opacity`}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ─── Toast container (mount once in layout) ───

export function ToastContainer() {
  const [items, setItems] = useState<ToastData[]>([]);

  useEffect(() => {
    listeners.push(setItems);
    return () => {
      listeners = listeners.filter((fn) => fn !== setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-96">
      {items.map((t) => (
        <ToastItem key={t.id} data={t} onClose={() => removeToast(t.id)} />
      ))}
    </div>
  );
}
