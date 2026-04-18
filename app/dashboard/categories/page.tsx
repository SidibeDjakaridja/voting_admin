"use client";

import {
  FolderOpen,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Power,
  PowerOff,
  X,
  Loader2,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import {
  getAllCategories,
  createCategory,
  updateCategory,
  activateCategory,
  deactivateCategory,
  type Category,
} from "@/lib/services/categories";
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

export default function CategoriesPage() {
  const canEdit = isSuperAdmin();
  const [search, setSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal create/edit
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | null>(null);
  const [confirmType, setConfirmType] = useState<"warning" | "danger">("warning");
  const [confirmTitle, setConfirmTitle] = useState("");
  const [confirmMessage, setConfirmMessage] = useState("");
  const [confirmLabel, setConfirmLabel] = useState("Confirmer");
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setError(null);
      const data = await getAllCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = categories.filter((c) => c.is_active).length;
  const inactiveCount = categories.length - activeCount;

  const [page, setPage] = useState(1);
  const { totalPages, paginate } = usePagination(filtered);
  const paginatedCategories = paginate(page);

  // Reset page when search changes
  useEffect(() => { setPage(1); }, [search]);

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
    setModalMode("create");
    setCategoryName("");
    setEditingCategory(null);
    setModalOpen(true);
  }

  // Open edit modal — show warning confirm first
  function openEditModal(cat: Category) {
    setOpenMenu(null);
    askConfirm(
      "warning",
      "Modifier la catégorie",
      `Voulez-vous modifier la catégorie "${cat.name}" ?`,
      "Modifier",
      async () => {
        setModalMode("edit");
        setCategoryName(cat.name);
        setEditingCategory(cat);
        setModalOpen(true);
      }
    );
  }

  // Submit create or edit
  async function handleSubmit() {
    if (!categoryName.trim()) return;
    setSubmitting(true);
    try {
      if (modalMode === "create") {
        await createCategory(categoryName.trim());
        toast("success", "Catégorie créée avec succès");
      } else if (editingCategory) {
        await updateCategory(editingCategory.id, categoryName.trim());
        toast("success", "Catégorie modifiée avec succès");
      }
      setModalOpen(false);
      setCategoryName("");
      await fetchCategories();
    } catch (err) {
      toast("danger", err instanceof Error ? err.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  }

  // Toggle activate / deactivate — show confirm first
  function handleToggleStatus(cat: Category) {
    setOpenMenu(null);
    if (cat.is_active) {
      askConfirm(
        "danger",
        "Désactiver la catégorie",
        `Êtes-vous sûr de vouloir désactiver la catégorie "${cat.name}" ?`,
        "Désactiver",
        async () => {
          try {
            await deactivateCategory(cat.id);
            toast("success", `Catégorie "${cat.name}" désactivée`);
            await fetchCategories();
          } catch (err) {
            toast("danger", err instanceof Error ? err.message : "Erreur");
          }
        }
      );
    } else {
      askConfirm(
        "warning",
        "Activer la catégorie",
        `Voulez-vous réactiver la catégorie "${cat.name}" ?`,
        "Activer",
        async () => {
          try {
            await activateCategory(cat.id);
            toast("success", `Catégorie "${cat.name}" activée`);
            await fetchCategories();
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
            Gestion des Catégories
          </h1>
          <p className="text-sm text-[#71717a] mt-1">
            Gérer les catégories de compétition
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Nouvelle Catégorie
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-violet-50">
            <FolderOpen className="h-5 w-5 text-violet-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{categories.length}</p>
            <p className="text-sm text-[#71717a]">Total Catégories</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-emerald-50">
            <Power className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{activeCount}</p>
            <p className="text-sm text-[#71717a]">Actives</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-red-50">
            <PowerOff className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{inactiveCount}</p>
            <p className="text-sm text-[#71717a]">Inactives</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
        <input
          type="text"
          placeholder="Rechercher une catégorie..."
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
            onClick={() => { setLoading(true); fetchCategories(); }}
            className="ml-3 font-semibold underline"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Category Cards */}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {paginatedCategories.map((cat) => (
            <div
              key={cat.id}
              className={`relative rounded-xl border bg-white p-6 transition-shadow hover:shadow-md ${
                cat.is_active ? "border-[#e5e5e5]" : "border-red-200 opacity-75"
              }`}
            >
              {/* Menu */}
              {canEdit && (
              <div className="absolute right-4 top-4">
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === cat.id ? null : cat.id)
                  }
                  className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b] transition-colors"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                {openMenu === cat.id && (
                  <div className="absolute right-0 top-8 z-10 w-44 rounded-lg border border-[#e5e5e5] bg-white py-1 shadow-lg">
                    <button
                      onClick={() => openEditModal(cat)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#09090b] hover:bg-[#f4f4f5]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </button>
                    <button
                      onClick={() => handleToggleStatus(cat)}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-sm ${
                        cat.is_active
                          ? "text-red-600 hover:bg-red-50"
                          : "text-emerald-600 hover:bg-emerald-50"
                      }`}
                    >
                      {cat.is_active ? (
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

              {/* Icon + Name */}
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-violet-50 p-2.5">
                  <FolderOpen className="h-5 w-5 text-violet-500" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#09090b]">
                    {cat.name}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      cat.is_active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        cat.is_active ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {cat.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-5 flex items-center justify-between text-xs text-[#a1a1aa]">
                <span>Créée le {formatDate(cat.created_at)}</span>
                {cat.updated_at !== cat.created_at && (
                  <span>Modifiée le {formatDate(cat.updated_at)}</span>
                )}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-3 rounded-xl border border-[#e5e5e5] bg-white py-16 text-center text-[#a1a1aa]">
              Aucune catégorie trouvée
            </div>
          )}
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      {/* Modal Create / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">
                {modalMode === "create"
                  ? "Nouvelle Catégorie"
                  : "Modifier la Catégorie"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="block text-sm font-medium text-[#09090b] mb-1.5">
              Nom de la catégorie
            </label>
            <input
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="Ex: Chant, Danse, Rap Gospel..."
              className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              autoFocus
            />

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmit}
                disabled={!categoryName.trim() || submitting}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {modalMode === "create" ? "Créer" : "Enregistrer"}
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
