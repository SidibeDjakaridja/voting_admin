"use client";

import {
  Users,
  UserCheck,
  UserX,
  Search,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Eye,
  Power,
  PowerOff,
  X,
  Loader2,
  ImageIcon,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import {
  getAllCandidates,
  createCandidate,
  updateCandidate,
  activateCandidate,
  deactivateCandidate,
  deleteCandidate,
  type Candidate,
} from "@/lib/services/candidates";
import { getAllCategories, type Category } from "@/lib/services/categories";
import { toast } from "@/components/toast";
import ConfirmModal from "@/components/confirm-modal";
import { isSuperAdmin } from "@/lib/services/auth";
import Pagination, { usePagination } from "@/components/pagination";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function imageUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${BASE_URL}/${path}`;
}

export default function CandidatsPage() {
  const canEdit = isSuperAdmin();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View modal
  const [viewCandidate, setViewCandidate] = useState<Candidate | null>(null);

  // Create/Edit modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [formData, setFormData] = useState({
    category_id: "",
    candidate_number: "",
    pseudo: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
      const [candidatesData, categoriesData] = await Promise.all([
        getAllCandidates(),
        getAllCategories(),
      ]);
      setCandidates(Array.isArray(candidatesData) ? candidatesData : []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function getCategoryName(categoryId: string) {
    const cat = categories.find((c) => String(c.id) === String(categoryId));
    return cat?.name ?? "—";
  }

  const filtered = candidates.filter((c) => {
    const matchSearch = c.pseudo.toLowerCase().includes(search.toLowerCase()) ||
      c.candidate_number.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === "all" || String(c.category_id) === categoryFilter;
    const matchStatus = statusFilter === "all" ||
      (statusFilter === "active" ? c.is_active : !c.is_active);
    return matchSearch && matchCategory && matchStatus;
  });

  const activeCount = filtered.filter((c) => c.is_active).length;

  const [page, setPage] = useState(1);
  const { totalPages, paginate } = usePagination(filtered);
  const paginatedCandidates = paginate(page);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, categoryFilter, statusFilter]);

  function isMenuBottom(index: number) {
    return index >= paginatedCandidates.length - 2;
  }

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

  // View
  function handleView(c: Candidate) {
    setOpenMenu(null);
    setViewCandidate(c);
  }

  // Open create modal
  function openCreateModal() {
    setFormMode("create");
    setFormData({ category_id: categories[0] ? String(categories[0].id) : "", candidate_number: "", pseudo: "" });
    setImageFile(null);
    setCoverFile(null);
    setEditingCandidate(null);
    setFormModalOpen(true);
  }

  // Open edit modal
  function handleEdit(c: Candidate) {
    setOpenMenu(null);
    askConfirm("warning", "Modifier le candidat", `Voulez-vous modifier "${c.pseudo}" ?`, "Modifier", async () => {
      setFormMode("edit");
      setEditingCandidate(c);
      setFormData({
        category_id: String(c.category_id),
        candidate_number: c.candidate_number,
        pseudo: c.pseudo,
      });
      setImageFile(null);
      setCoverFile(null);
      setFormModalOpen(true);
    });
  }

  // Submit create or edit
  async function handleFormSubmit() {
    if (!formData.pseudo.trim() || !formData.category_id) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      if (formMode === "edit" && editingCandidate) {
        fd.append("id", String(editingCandidate.id));
      }
      fd.append("category_id", formData.category_id);
      fd.append("candidate_number", formData.candidate_number.trim());
      fd.append("pseudo", formData.pseudo.trim());
      if (imageFile) fd.append("image", imageFile);
      if (coverFile) fd.append("cover", coverFile);

      if (formMode === "create") {
        await createCandidate(fd);
        toast("success", "Candidat créé avec succès");
      } else {
        await updateCandidate(fd);
        toast("success", "Candidat modifié avec succès");
      }
      setFormModalOpen(false);
      await fetchData();
    } catch (err) {
      toast("danger", err instanceof Error ? err.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  }

  // Toggle status
  function handleToggleStatus(c: Candidate) {
    setOpenMenu(null);
    if (c.is_active) {
      askConfirm("danger", "Désactiver le candidat", `Êtes-vous sûr de vouloir désactiver "${c.pseudo}" ?`, "Désactiver", async () => {
        try {
          await deactivateCandidate(c.id);
          toast("success", `"${c.pseudo}" désactivé`);
          await fetchData();
        } catch (err) {
          toast("danger", err instanceof Error ? err.message : "Erreur");
        }
      });
    } else {
      askConfirm("warning", "Activer le candidat", `Voulez-vous réactiver "${c.pseudo}" ?`, "Activer", async () => {
        try {
          await activateCandidate(c.id);
          toast("success", `"${c.pseudo}" activé`);
          await fetchData();
        } catch (err) {
          toast("danger", err instanceof Error ? err.message : "Erreur");
        }
      });
    }
  }

  // Delete
  function handleDelete(c: Candidate) {
    setOpenMenu(null);
    askConfirm("danger", "Supprimer le candidat", `Êtes-vous sûr de vouloir supprimer "${c.pseudo}" ? Cette action est irréversible.`, "Supprimer", async () => {
      try {
        await deleteCandidate(c.id);
        toast("success", `"${c.pseudo}" supprimé`);
        await fetchData();
      } catch (err) {
        toast("danger", err instanceof Error ? err.message : "Erreur");
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#09090b]">Gestion des Candidats</h1>
          <p className="text-sm text-[#71717a] mt-1">Gérer les candidats de la plateforme</p>
        </div>
        {canEdit && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Nouveau Candidat
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-emerald-50">
            <Users className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{filtered.length}</p>
            <p className="text-sm text-[#71717a]">Total</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-blue-50">
            <UserCheck className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{activeCount}</p>
            <p className="text-sm text-[#71717a]">Actifs</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-red-50">
            <UserX className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{filtered.length - activeCount}</p>
            <p className="text-sm text-[#71717a]">Inactifs</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[250px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
          <input
            type="text"
            placeholder="Rechercher par pseudo ou numéro..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-[#e5e5e5] bg-white px-4 py-2.5 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#e5e5e5] bg-white px-4 py-2.5 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
        >
          <option value="all">Tous les statuts</option>
          <option value="active">Actif</option>
          <option value="inactive">Inactif</option>
        </select>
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
          <button onClick={() => { setLoading(true); fetchData(); }} className="ml-3 font-semibold underline">Réessayer</button>
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div className="rounded-xl border border-[#e5e5e5] bg-white overflow-visible">
          <div className="overflow-visible">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#f4f4f5] text-left">
                  <th className="px-5 py-3 font-medium text-[#a1a1aa] w-12">N°</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Candidat</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Catégorie</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Statut</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Inscrit le</th>
                  {canEdit && <th className="px-5 py-3 font-medium text-[#a1a1aa] w-16">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f4f5]">
                {paginatedCandidates.map((c, index) => (
                  <tr key={c.id} className={`hover:bg-[#fafafa] transition-colors ${!c.is_active ? "opacity-60" : ""}`}>
                    <td className="px-5 py-3.5 text-[#a1a1aa] font-medium">{c.candidate_number}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {c.image ? (
                          <img
                            src={imageUrl(c.image)}
                            alt={c.pseudo}
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700">
                            {c.pseudo.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-medium text-[#09090b]">{c.pseudo}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-full bg-[#f4f4f5] px-2.5 py-0.5 text-xs font-medium text-[#71717a]">
                        {getCategoryName(c.category_id)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${c.is_active ? "bg-emerald-500" : "bg-red-500"}`} />
                        {c.is_active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#a1a1aa]">{formatDate(c.created_at)}</td>
                    {canEdit && (
                      <td className="px-5 py-3.5">
                        <div className="relative">
                          <button
                            onClick={() => setOpenMenu(openMenu === c.id ? null : c.id)}
                            className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b] transition-colors"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                          {openMenu === c.id && (
                            <div className={`absolute right-0 z-10 w-44 rounded-lg border border-[#e5e5e5] bg-white py-1 shadow-lg ${
                              isMenuBottom(index) ? "bottom-8" : "top-8"
                            }`}>
                              <button onClick={() => handleView(c)} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#09090b] hover:bg-[#f4f4f5]">
                                <Eye className="h-3.5 w-3.5" />
                                Voir
                              </button>
                              <button onClick={() => handleEdit(c)} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#09090b] hover:bg-[#f4f4f5]">
                                <Pencil className="h-3.5 w-3.5" />
                                Modifier
                              </button>
                              <button
                                onClick={() => handleToggleStatus(c)}
                                className={`flex w-full items-center gap-2 px-3 py-2 text-sm ${c.is_active ? "text-amber-600 hover:bg-amber-50" : "text-emerald-600 hover:bg-emerald-50"}`}
                              >
                                {c.is_active ? <><PowerOff className="h-3.5 w-3.5" /> Désactiver</> : <><Power className="h-3.5 w-3.5" /> Activer</>}
                              </button>
                              <button onClick={() => handleDelete(c)} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                                <Trash2 className="h-3.5 w-3.5" />
                                Supprimer
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={canEdit ? 6 : 5} className="px-5 py-10 text-center text-[#a1a1aa]">
                      Aucun candidat trouvé
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4">
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">Détails du candidat</h2>
              <button onClick={() => setViewCandidate(null)} className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col items-center mb-5">
              {viewCandidate.image ? (
                <img src={imageUrl(viewCandidate.image)} alt={viewCandidate.pseudo} className="h-20 w-20 rounded-full object-cover mb-3" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700 mb-3">
                  {viewCandidate.pseudo.charAt(0).toUpperCase()}
                </div>
              )}
              <h3 className="text-base font-semibold text-[#09090b]">{viewCandidate.pseudo}</h3>
              <p className="text-sm text-[#71717a]">N° {viewCandidate.candidate_number}</p>
            </div>
            {viewCandidate.cover && (
              <img src={imageUrl(viewCandidate.cover)} alt="Cover" className="w-full h-32 rounded-lg object-cover mb-4" />
            )}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#71717a]">Catégorie</span>
                <span className="font-medium text-[#09090b]">{getCategoryName(viewCandidate.category_id)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717a]">Statut</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  viewCandidate.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${viewCandidate.is_active ? "bg-emerald-500" : "bg-red-500"}`} />
                  {viewCandidate.is_active ? "Actif" : "Inactif"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717a]">Inscrit le</span>
                <span className="text-[#09090b]">{formatDate(viewCandidate.created_at)}</span>
              </div>
            </div>
            <button onClick={() => setViewCandidate(null)} className="mt-5 w-full rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors">
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#09090b]">
                {formMode === "create" ? "Nouveau Candidat" : "Modifier le Candidat"}
              </h2>
              <button onClick={() => setFormModalOpen(false)} className="rounded-lg p-1.5 text-[#a1a1aa] hover:bg-[#f4f4f5] hover:text-[#09090b]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Pseudo</label>
                <input
                  type="text"
                  value={formData.pseudo}
                  onChange={(e) => setFormData({ ...formData, pseudo: e.target.value })}
                  placeholder="Nom du candidat"
                  className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#09090b] mb-1.5">Catégorie</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                  >
                    <option value="">Sélectionner</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#09090b] mb-1.5">Numéro</label>
                  <input
                    type="text"
                    value={formData.candidate_number}
                    onChange={(e) => setFormData({ ...formData, candidate_number: e.target.value })}
                    placeholder="01"
                    className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 px-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Photo du candidat</label>
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-dashed border-[#e5e5e5] bg-[#fafafa] px-4 py-3 text-sm text-[#71717a] hover:border-emerald-500 transition-colors">
                  <ImageIcon className="h-5 w-5 text-[#a1a1aa]" />
                  <span>{imageFile ? imageFile.name : "Choisir une image..."}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#09090b] mb-1.5">Photo de couverture</label>
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-dashed border-[#e5e5e5] bg-[#fafafa] px-4 py-3 text-sm text-[#71717a] hover:border-emerald-500 transition-colors">
                  <ImageIcon className="h-5 w-5 text-[#a1a1aa]" />
                  <span>{coverFile ? coverFile.name : "Choisir une couverture..."}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button onClick={() => setFormModalOpen(false)} className="rounded-lg border border-[#e5e5e5] px-4 py-2.5 text-sm font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors">
                Annuler
              </button>
              <button
                onClick={handleFormSubmit}
                disabled={!formData.pseudo.trim() || !formData.category_id || submitting}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {formMode === "create" ? "Créer" : "Enregistrer"}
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
