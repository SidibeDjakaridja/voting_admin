"use client";

import {
  ShieldCheck,
  Search,
  Plus,
  MoreHorizontal,
  Pencil,
  Power,
  PowerOff,
  X,
  Loader2,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import {
  getAllAdmins,
  createAdmin,
  updateAdmin,
  activateAdmin,
  deactivateAdmin,
  type Admin,
} from "@/lib/services/admins";
import { toast } from "@/components/toast";
import ConfirmModal from "@/components/confirm-modal";
import { isSuperAdmin } from "@/lib/services/auth";
import Pagination, { usePagination } from "@/components/pagination";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminsPage() {
  const canEdit = isSuperAdmin();
  const [search, setSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [editForm, setEditForm] = useState({ first_name: "", last_name: "", phone_number: "" });
  const [submitting, setSubmitting] = useState(false);

  // Create modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    first_name: "", last_name: "", email: "", phone_number: "", password: "", role: "2",
  });


  // Confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | null>(null);
  const [confirmType, setConfirmType] = useState<"warning" | "danger">("warning");
  const [confirmTitle, setConfirmTitle] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [confirmLabel, setConfirmLabel] = useState("Confirmer");
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchAdmins = useCallback(async () => {
    try {
      setError(null);
      const data = await getAllAdmins();
      setAdmins(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const filtered = admins.filter(
    (a) =>
      a.first_name.toLowerCase().includes(search.toLowerCase()) ||
      a.last_name.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = admins.filter((a) => a.is_active).length;

  const [page, setPage] = useState(1);
  const { totalPages, paginate } = usePagination(filtered);
  const paginatedAdmins = paginate(page);

  // Reset page when search changes
  useEffect(() => { setPage(1); }, [search]);

  function isMenuBottom(index: number) {
    return index >= paginatedAdmins.length - 2;
  }

  // Show confirm modal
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

  // Open create modal
  function openCreateModal() {
    setCreateForm({ first_name: "", last_name: "", email: "", phone_number: "", password: "", role: "2" });
    setCreateModalOpen(true);
  }

  // Open edit modal — warning confirm first
  function openEditModal(admin: Admin) {
    setOpenMenu(null);
    askConfirm(
      "warning",
      "Modifier l'administrateur",
      `Voulez-vous modifier le compte de ${admin.first_name} ${admin.last_name} ?`,
      "Modifier",
      async () => {
        setEditingAdmin(admin);
        setEditForm({
          first_name: admin.first_name,
          last_name: admin.last_name,
          phone_number: admin.phone_number,
        });
        setEditModalOpen(true);
      }
    );
  }

  // Submit create
  async function handleCreateSubmit() {
    const { first_name, last_name, email, phone_number, password, role } = createForm;
    if (!first_name.trim() || !last_name.trim() || !email.trim() || !password.trim()) return;
    setSubmitting(true);
    try {
      await createAdmin({
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        email: email.trim(),
        phone_number: phone_number.trim(),
        password,
        role,
      });
      setCreateModalOpen(false);
      toast("success", "Administrateur créé avec succès");
      await fetchAdmins();
    } catch (err) {
      toast("danger", err instanceof Error ? err.message : "Erreur lors de la création");
    } finally {
      setSubmitting(false);
    }
  }

  // Submit edit
  async function handleEditSubmit() {
    if (!editingAdmin || !editForm.first_name.trim() || !editForm.last_name.trim()) return;
    setSubmitting(true);
    try {
      await updateAdmin(editingAdmin.id, {
        first_name: editForm.first_name.trim(),
        last_name: editForm.last_name.trim(),
        phone_number: editForm.phone_number.trim(),
      });
      setEditModalOpen(false);
      toast("success", "Administrateur modifié avec succès");
      await fetchAdmins();
    } catch (err) {
      toast("danger", err instanceof Error ? err.message : "Erreur lors de la modification");
    } finally {
      setSubmitting(false);
    }
  }

  // Toggle activate / deactivate — confirm first
  function handleToggleStatus(admin: Admin) {
    setOpenMenu(null);
    if (admin.is_active) {
      askConfirm(
        "danger",
        "Désactiver l'administrateur",
        `Êtes-vous sûr de vouloir désactiver le compte de ${admin.first_name} ${admin.last_name} ?`,
        "Désactiver",
        async () => {
          try {
            await deactivateAdmin(admin.id);
            toast("success", `${admin.first_name} ${admin.last_name} a été désactivé`);
            await fetchAdmins();
          } catch (err) {
            toast("danger", err instanceof Error ? err.message : "Erreur");
          }
        }
      );
    } else {
      askConfirm(
        "warning",
        "Activer l'administrateur",
        `Voulez-vous réactiver le compte de ${admin.first_name} ${admin.last_name} ?`,
        "Activer",
        async () => {
          try {
            await activateAdmin(admin.id);
            toast("success", `${admin.first_name} ${admin.last_name} a été activé`);
            await fetchAdmins();
          } catch (err) {
            toast("danger", err instanceof Error ? err.message : "Erreur");
          }
        }
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#09090b]">
            Gestion des Administrateurs
          </h1>
          <p className="text-sm text-[#71717a] mt-1">
            Gérer les comptes administrateurs de la plateforme
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Nouvel Administrateur
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-violet-50">
            <ShieldCheck className="h-5 w-5 text-violet-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{admins.length}</p>
            <p className="text-sm text-[#71717a]">Total</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-emerald-50">
            <Power className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{activeCount}</p>
            <p className="text-sm text-[#71717a]">Actifs</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-red-50">
            <PowerOff className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{admins.length - activeCount}</p>
            <p className="text-sm text-[#71717a]">Inactifs</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
        <input
          type="text"
          placeholder="Rechercher un administrateur..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
        />
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          <span className="ml-2 text-sm text-[#71717a]">Chargement...</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
          <button
            onClick={() => { setLoading(true); fetchAdmins(); }}
            className="ml-3 font-semibold underline"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div className="rounded-xl border border-[#e5e5e5] bg-white overflow-visible">
          <div className={`grid ${canEdit ? "grid-cols-[1fr_1fr_1fr_100px_120px_48px]" : "grid-cols-[1fr_1fr_1fr_100px_120px]"} gap-4 border-b border-[#e5e5e5] bg-[#fafafa] rounded-t-xl px-5 py-3 text-xs font-medium text-[#a1a1aa]`}>
            <span>Nom</span>
            <span>Email</span>
            <span>Téléphone</span>
            <span className="text-center">Statut</span>
            <span>Inscrit le</span>
            {canEdit && <span />}
          </div>

          <div className="divide-y divide-[#f4f4f5]">
            {paginatedAdmins.map((admin, index) => (
              <div
                key={admin.id}
                className={`grid ${canEdit ? "grid-cols-[1fr_1fr_1fr_100px_120px_48px]" : "grid-cols-[1fr_1fr_1fr_100px_120px]"} gap-4 px-5 py-4 text-sm items-center ${
                  !admin.is_active ? "opacity-60" : ""
                }`}
              >
                <span className="font-medium text-[#09090b]">
                  {admin.first_name} {admin.last_name}
                </span>
                <span className="text-[#71717a] truncate">{admin.email}</span>
                <span className="text-[#71717a]">{admin.phone_number}</span>
                <span className="flex justify-center">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      admin.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        admin.is_active ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {admin.is_active ? "Actif" : "Inactif"}
                  </span>
                </span>
                <span className="text-xs text-[#a1a1aa]">
                  {formatDate(admin.created_at)}
                </span>

                {canEdit && (
                <div className="relative">
                  <button
                    onClick={() => setOpenMenu(openMenu === admin.id ? null : admin.id)}
                    className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b] transition-colors"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                  {openMenu === admin.id && (
                    <div className={`absolute right-0 z-10 w-52 rounded-lg border border-[#e5e5e5] bg-white py-1 shadow-lg ${
                      isMenuBottom(index) ? "bottom-8" : "top-8"
                    }`}>
                      <button
                        onClick={() => openEditModal(admin)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#09090b] hover:bg-[#f4f4f5]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Modifier
                      </button>
                      <button
                        onClick={() => handleToggleStatus(admin)}
                        className={`flex w-full items-center gap-2 px-3 py-2 text-sm ${
                          admin.is_active
                            ? "text-red-600 hover:bg-red-50"
                            : "text-emerald-600 hover:bg-emerald-50"
                        }`}
                      >
                        {admin.is_active ? (
                          <>
                            <PowerOff className="h-3.5 w-3.5" />
                            Désactiver
                          </>
                        ) : (
                          <>
                            <Power className="h-3.5 w-3.5" />
                            Activer
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
                )}
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="py-16 text-center text-[#a1a1aa]">
                Aucun administrateur trouvé
              </div>
            )}
          </div>
          <div className="px-5 pb-4">
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Modal Create Admin */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">
                Nouvel Administrateur
              </h2>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#09090b] mb-1.5">Nom</label>
                  <input
                    type="text"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    placeholder="Sidibé"
                    className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#09090b] mb-1.5">Prénom</label>
                  <input
                    type="text"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    placeholder="Djakaridja"
                    className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Email</label>
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="admin@example.com"
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Téléphone</label>
                <input
                  type="text"
                  value={createForm.phone_number}
                  onChange={(e) => setCreateForm({ ...createForm, phone_number: e.target.value })}
                  placeholder="+2250700000000"
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Mot de passe</label>
                <input
                  type="password"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Rôle</label>
                <select
                  value={createForm.role}
                  onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                >
                  <option value="1">Super Admin</option>
                  <option value="2">Admin</option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateSubmit}
                disabled={!createForm.first_name.trim() || !createForm.last_name.trim() || !createForm.email.trim() || !createForm.password.trim() || submitting}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Créer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Admin */}
      {editModalOpen && editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">
                Modifier l&apos;administrateur
              </h2>
              <button
                onClick={() => setEditModalOpen(false)}
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Nom</label>
                <input
                  type="text"
                  value={editForm.first_name}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Prénom</label>
                <input
                  type="text"
                  value={editForm.last_name}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Téléphone</label>
                <input
                  type="text"
                  value={editForm.phone_number}
                  onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                  placeholder="+2250700000000"
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setEditModalOpen(false)}
                className="rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleEditSubmit}
                disabled={!editForm.first_name.trim() || !editForm.last_name.trim() || submitting}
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
