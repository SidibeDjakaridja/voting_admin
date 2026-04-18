"use client";

import { Pencil, X, Loader2, Settings, CalendarClock } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "@/components/toast";
import ConfirmModal from "@/components/confirm-modal";
import { isSuperAdmin } from "@/lib/services/auth";
import {
  getAllConfigurations,
  updateConfiguration,
  type Configuration,
} from "@/lib/services/configurations";
import {
  getAllReminds,
  updateRemind,
  type Remind,
} from "@/lib/services/reminds";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toInputDatetime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function daysRemaining(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Expiré";
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return `${days} jour${days > 1 ? "s" : ""} restant${days > 1 ? "s" : ""}`;
}

export default function ConfigurationsPage() {
  const canEdit = isSuperAdmin();
  const [configurations, setConfigurations] = useState<Configuration[]>([]);
  const [reminds, setReminds] = useState<Remind[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit config modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<Configuration | null>(null);
  const [editForm, setEditForm] = useState({ libelle: "", amount: "" });
  const [submitting, setSubmitting] = useState(false);

  // Edit remind modal
  const [remindModalOpen, setRemindModalOpen] = useState(false);
  const [editingRemind, setEditingRemind] = useState<Remind | null>(null);
  const [remindForm, setRemindForm] = useState({ libelle: "", date: "" });

  // Confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | null>(null);
  const [confirmType, setConfirmType] = useState<"warning" | "danger">("warning");
  const [confirmTitle, setConfirmTitle] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [confirmLabel, setConfirmLabel] = useState("Confirmer");
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [configData, remindData] = await Promise.all([
        getAllConfigurations(),
        getAllReminds(),
      ]);
      setConfigurations(Array.isArray(configData) ? configData : []);
      setReminds(Array.isArray(remindData) ? remindData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function askConfirm(
    type: "warning" | "danger",
    title: string,
    message: string,
    label: string,
    action: () => Promise<void>
  ) {
    setConfirmType(type);
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmLabel(label);
    setConfirmAction(() => action);
    setConfirmOpen(true);
  }

  async function handleConfirm() {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      await confirmAction();
    } finally {
      setConfirmLoading(false);
      setConfirmOpen(false);
      setConfirmAction(null);
    }
  }

  // --- Configurations ---
  function handleEditConfig(config: Configuration) {
    askConfirm(
      "warning",
      "Modifier la configuration",
      `Voulez-vous modifier "${config.libelle}" ?`,
      "Modifier",
      async () => {
        setEditingConfig(config);
        setEditForm({ libelle: config.libelle, amount: config.amount });
        setEditModalOpen(true);
      }
    );
  }

  async function handleEditConfigSubmit() {
    if (!editingConfig || !editForm.libelle.trim() || !editForm.amount.trim()) return;
    setSubmitting(true);
    try {
      await updateConfiguration(editingConfig.id, {
        libelle: editForm.libelle.trim(),
        amount: editForm.amount.trim(),
      });
      setEditModalOpen(false);
      toast("success", "Configuration modifiée avec succès");
      await fetchData();
    } catch (err) {
      toast("danger", err instanceof Error ? err.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  }

  // --- Reminds ---
  function handleEditRemind(remind: Remind) {
    askConfirm(
      "warning",
      "Modifier la date limite",
      `Voulez-vous modifier "${remind.libelle}" ?`,
      "Modifier",
      async () => {
        setEditingRemind(remind);
        setRemindForm({ libelle: remind.libelle, date: toInputDatetime(remind.date) });
        setRemindModalOpen(true);
      }
    );
  }

  async function handleRemindSubmit() {
    if (!editingRemind || !remindForm.libelle.trim() || !remindForm.date) return;
    setSubmitting(true);
    try {
      await updateRemind(editingRemind.id, {
        libelle: remindForm.libelle.trim(),
        date: new Date(remindForm.date).toISOString(),
      });
      setRemindModalOpen(false);
      toast("success", "Date limite modifiée avec succès");
      await fetchData();
    } catch (err) {
      toast("danger", err instanceof Error ? err.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <span className="ml-2 text-sm text-[#71717a]">Chargement...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        {error}
        <button onClick={() => { setLoading(true); fetchData(); }} className="ml-3 font-semibold underline">Réessayer</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#09090b]">Configurations</h1>
        <p className="text-sm text-[#71717a] mt-1">Paramètres de la plateforme de voting</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 max-w-lg">
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-violet-50">
            <Settings className="h-5 w-5 text-violet-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{configurations.length}</p>
            <p className="text-sm text-[#71717a]">Configurations</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-orange-50">
            <CalendarClock className="h-5 w-5 text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{reminds.length}</p>
            <p className="text-sm text-[#71717a]">Échéances</p>
          </div>
        </div>
      </div>

      {/* Reminds - Date limits */}
      <div className="rounded-xl border border-[#e5e5e5] bg-white">
        <div className="flex items-center gap-2 border-b border-[#e5e5e5] px-5 py-4">
          <CalendarClock className="h-5 w-5 text-orange-500" />
          <div>
            <h2 className="text-base font-semibold text-[#09090b]">Dates Limites</h2>
            <p className="text-xs text-[#a1a1aa]">Échéances et dates limites de la plateforme</p>
          </div>
        </div>
        <div className="divide-y divide-[#f4f4f5]">
          {reminds.map((remind) => {
            const isExpired = new Date(remind.date).getTime() <= Date.now();
            return (
              <div key={remind.id} className="flex items-center justify-between px-5 py-4">
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#09090b]">{remind.libelle}</p>
                  <p className="text-sm text-[#71717a] mt-0.5">{formatDateTime(remind.date)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    isExpired
                      ? "bg-red-50 text-red-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${isExpired ? "bg-red-500" : "bg-emerald-500 animate-pulse"}`} />
                    {daysRemaining(remind.date)}
                  </span>
                  {canEdit && (
                    <button
                      onClick={() => handleEditRemind(remind)}
                      className="rounded p-1.5 text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {reminds.length === 0 && (
            <div className="py-10 text-center text-[#a1a1aa] text-sm">Aucune échéance</div>
          )}
        </div>
      </div>

      {/* Configurations Table */}
      <div className="rounded-xl border border-[#e5e5e5] bg-white">
        <div className="flex items-center gap-2 border-b border-[#e5e5e5] px-5 py-4">
          <Settings className="h-5 w-5 text-violet-500" />
          <div>
            <h2 className="text-base font-semibold text-[#09090b]">Tarification</h2>
            <p className="text-xs text-[#a1a1aa]">Paramètres de tarification des votes</p>
          </div>
        </div>

        <div className={`grid ${canEdit ? "grid-cols-[1fr_120px_100px_140px_60px]" : "grid-cols-[1fr_120px_100px_140px]"} gap-4 border-b border-[#f4f4f5] bg-[#fafafa] px-5 py-3 text-xs font-medium text-[#a1a1aa]`}>
          <span>Libellé</span>
          <span className="text-right">Montant</span>
          <span className="text-center">Statut</span>
          <span>Dernière modification</span>
          {canEdit && <span />}
        </div>

        <div className="divide-y divide-[#f4f4f5]">
          {configurations.map((config) => (
            <div
              key={config.id}
              className={`grid ${canEdit ? "grid-cols-[1fr_120px_100px_140px_60px]" : "grid-cols-[1fr_120px_100px_140px]"} gap-4 px-5 py-4 text-sm items-center ${
                !config.is_active ? "opacity-60" : ""
              }`}
            >
              <span className="font-medium text-[#09090b]">{config.libelle}</span>
              <span className="text-right font-semibold text-emerald-600">{Number(config.amount).toLocaleString("fr-FR")} F</span>
              <span className="flex justify-center">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    config.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${config.is_active ? "bg-emerald-500" : "bg-red-500"}`} />
                  {config.is_active ? "Actif" : "Inactif"}
                </span>
              </span>
              <span className="text-xs text-[#a1a1aa]">{formatDate(config.updated_at)}</span>
              {canEdit && (
                <div className="flex justify-end">
                  <button
                    onClick={() => handleEditConfig(config)}
                    className="rounded p-1.5 text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}

          {configurations.length === 0 && (
            <div className="py-16 text-center text-[#a1a1aa]">Aucune configuration</div>
          )}
        </div>
      </div>

      {/* Edit Config Modal */}
      {editModalOpen && editingConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">Modifier la configuration</h2>
              <button onClick={() => setEditModalOpen(false)} className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Libellé</label>
                <input
                  type="text"
                  value={editForm.libelle}
                  onChange={(e) => setEditForm({ ...editForm, libelle: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Montant (FCFA)</label>
                <input
                  type="text"
                  value={editForm.amount}
                  onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                  placeholder="500"
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button onClick={() => setEditModalOpen(false)} className="rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors">
                Annuler
              </button>
              <button
                onClick={handleEditConfigSubmit}
                disabled={!editForm.libelle.trim() || !editForm.amount.trim() || submitting}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Remind Modal */}
      {remindModalOpen && editingRemind && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">Modifier la date limite</h2>
              <button onClick={() => setRemindModalOpen(false)} className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Libellé</label>
                <input
                  type="text"
                  value={remindForm.libelle}
                  onChange={(e) => setRemindForm({ ...remindForm, libelle: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Date et heure</label>
                <input
                  type="datetime-local"
                  value={remindForm.date}
                  onChange={(e) => setRemindForm({ ...remindForm, date: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button onClick={() => setRemindModalOpen(false)} className="rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors">
                Annuler
              </button>
              <button
                onClick={handleRemindSubmit}
                disabled={!remindForm.libelle.trim() || !remindForm.date || submitting}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        open={confirmOpen}
        type={confirmType}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onCancel={() => { setConfirmOpen(false); setConfirmAction(null); }}
      />
    </div>
  );
}
