"use client";

import { User, KeyRound, Loader2, Mail, Phone } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getAdmin, saveSession, clearSession, type Admin } from "@/lib/services/auth";
import { updateAdmin, updatePassword } from "@/lib/services/admins";
import { toast } from "@/components/toast";
import ConfirmModal from "@/components/confirm-modal";

export default function ProfilPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);

  // Info form
  const [infoForm, setInfoForm] = useState({ first_name: "", last_name: "", phone_number: "" });
  const [savingInfo, setSavingInfo] = useState(false);

  // Password form
  const [pwForm, setPwForm] = useState({ old_password: "", new_password: "", confirm_password: "" });
  const [savingPw, setSavingPw] = useState(false);

  // Confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | null>(null);
  const [confirmType, setConfirmType] = useState<"warning" | "danger">("warning");
  const [confirmTitle, setConfirmTitle] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [confirmLabel, setConfirmLabel] = useState("Confirmer");
  const [confirmLoading, setConfirmLoading] = useState(false);

  useEffect(() => {
    const a = getAdmin();
    if (a) {
      setAdmin(a);
      setInfoForm({
        first_name: a.first_name,
        last_name: a.last_name,
        phone_number: a.phone_number || "",
      });
    }
  }, []);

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

  function handleSaveInfo() {
    if (!admin || !infoForm.first_name.trim() || !infoForm.last_name.trim()) return;
    askConfirm(
      "warning",
      "Modifier vos informations",
      "Voulez-vous enregistrer les modifications de votre profil ?",
      "Enregistrer",
      async () => {
        setSavingInfo(true);
        try {
          await updateAdmin(admin.id, {
            first_name: infoForm.first_name.trim(),
            last_name: infoForm.last_name.trim(),
            phone_number: infoForm.phone_number.trim(),
          });
          // Update localStorage
          const updated = {
            ...admin,
            first_name: infoForm.first_name.trim(),
            last_name: infoForm.last_name.trim(),
            phone_number: infoForm.phone_number.trim(),
          };
          setAdmin(updated);
          const token = localStorage.getItem("voting_admin_token") || "";
          saveSession(token, updated);
          toast("success", "Profil mis à jour avec succès");
        } catch (err) {
          toast("danger", err instanceof Error ? err.message : "Erreur");
        } finally {
          setSavingInfo(false);
        }
      }
    );
  }

  function handleChangePassword() {
    if (!admin || !pwForm.old_password || !pwForm.new_password) return;
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast("danger", "Les mots de passe ne correspondent pas");
      return;
    }
    askConfirm(
      "warning",
      "Changer le mot de passe",
      "Voulez-vous modifier votre mot de passe ?",
      "Confirmer",
      async () => {
        setSavingPw(true);
        try {
          await updatePassword(admin.id, pwForm.old_password, pwForm.new_password);
          toast("success", "Mot de passe modifié. Reconnectez-vous.");
          clearSession();
          router.replace("/login");
        } catch (err) {
          toast("danger", err instanceof Error ? err.message : "Erreur");
        } finally {
          setSavingPw(false);
        }
      }
    );
  }

  if (!admin) return null;

  const initials = `${admin.first_name.charAt(0)}${admin.last_name.charAt(0)}`.toUpperCase();

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#09090b]">Mon Profil</h1>
        <p className="text-sm text-[#71717a] mt-1">Gérer vos informations personnelles</p>
      </div>

      {/* Avatar + Name */}
      <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-6">
        <div className="h-16 w-16 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xl font-bold">
          {initials}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[#09090b]">
            {admin.first_name} {admin.last_name}
          </h2>
          <p className="text-sm text-[#71717a]">{admin.email}</p>
          <span className="inline-flex items-center gap-1 mt-1 rounded-full px-2 py-0.5 text-[10px] font-medium bg-emerald-50 text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {String(admin.role) === "1" ? "Super Admin" : "Admin"}
          </span>
        </div>
      </div>

      {/* Info Form */}
      <div className="rounded-xl border border-[#e5e5e5] bg-white p-6">
        <div className="flex items-center gap-2 mb-5">
          <User className="h-5 w-5 text-[#71717a]" />
          <h3 className="text-base font-semibold text-[#09090b]">Informations personnelles</h3>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#09090b] mb-1.5">Nom</label>
              <input
                type="text"
                value={infoForm.first_name}
                onChange={(e) => setInfoForm({ ...infoForm, first_name: e.target.value })}
                className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#09090b] mb-1.5">Prénom</label>
              <input
                type="text"
                value={infoForm.last_name}
                onChange={(e) => setInfoForm({ ...infoForm, last_name: e.target.value })}
                className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#09090b] mb-1.5">
              <span className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#a1a1aa]" />
                Email
              </span>
            </label>
            <input
              type="email"
              value={admin.email}
              disabled
              className="w-full rounded-lg border border-[#e5e5e5] bg-[#fafafa] py-2.5 px-4 text-sm text-[#a1a1aa] cursor-not-allowed"
            />
            <p className="mt-1 text-xs text-[#a1a1aa]">L&apos;email ne peut pas être modifié</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#09090b] mb-1.5">
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#a1a1aa]" />
                Téléphone
              </span>
            </label>
            <input
              type="text"
              value={infoForm.phone_number}
              onChange={(e) => setInfoForm({ ...infoForm, phone_number: e.target.value })}
              placeholder="+2250700000000"
              className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={handleSaveInfo}
            disabled={!infoForm.first_name.trim() || !infoForm.last_name.trim() || savingInfo}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {savingInfo && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer
          </button>
        </div>
      </div>

      {/* Password Form */}
      <div className="rounded-xl border border-[#e5e5e5] bg-white p-6">
        <div className="flex items-center gap-2 mb-5">
          <KeyRound className="h-5 w-5 text-[#71717a]" />
          <h3 className="text-base font-semibold text-[#09090b]">Changer le mot de passe</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#09090b] mb-1.5">Ancien mot de passe</label>
            <input
              type="password"
              value={pwForm.old_password}
              onChange={(e) => setPwForm({ ...pwForm, old_password: e.target.value })}
              className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#09090b] mb-1.5">Nouveau mot de passe</label>
              <input
                type="password"
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#09090b] mb-1.5">Confirmer le mot de passe</label>
              <input
                type="password"
                value={pwForm.confirm_password}
                onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={handleChangePassword}
            disabled={!pwForm.old_password || !pwForm.new_password || !pwForm.confirm_password || savingPw}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
            Changer le mot de passe
          </button>
        </div>
      </div>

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
