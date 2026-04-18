"use client";

import { AlertTriangle, XCircle, Loader2 } from "lucide-react";

export type ConfirmType = "warning" | "danger";

interface ConfirmModalProps {
  open: boolean;
  type: ConfirmType;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const config: Record<ConfirmType, { icon: typeof AlertTriangle; iconBg: string; iconColor: string; btnBg: string; btnHover: string }> = {
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
    btnBg: "bg-amber-500",
    btnHover: "hover:bg-amber-600",
  },
  danger: {
    icon: XCircle,
    iconBg: "bg-red-100",
    iconColor: "text-red-600",
    btnBg: "bg-red-600",
    btnHover: "hover:bg-red-700",
  },
};

export default function ConfirmModal({
  open,
  type,
  title,
  message,
  confirmLabel = "Confirmer",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  const c = config[type];
  const Icon = c.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <div className={`rounded-full p-3 ${c.iconBg} mb-4`}>
            <Icon className={`h-6 w-6 ${c.iconColor}`} />
          </div>
          <h3 className="text-lg font-semibold text-[#09090b] mb-2">{title}</h3>
          <p className="text-sm text-[#71717a]">{message}</p>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors ${c.btnBg} ${c.btnHover} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
