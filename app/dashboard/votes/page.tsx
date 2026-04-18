"use client";

import {
  Vote,
  Search,
  Phone,
  Banknote,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { getAllVotes, type Vote as VoteType } from "@/lib/services/votes";
import { getAllCandidates, type Candidate } from "@/lib/services/candidates";
import { getAllCategories, type Category } from "@/lib/services/categories";
import { isSuperAdmin } from "@/lib/services/auth";
import Pagination, { usePagination } from "@/components/pagination";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

function imageUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${API_BASE}/${path}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VotesPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [candidateFilter, setCandidateFilter] = useState("all");
  const [votes, setVotes] = useState<VoteType[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const superAdmin = isSuperAdmin();

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [votesData, candidatesData, categoriesData] = await Promise.all([
        getAllVotes(),
        getAllCandidates(),
        getAllCategories(),
      ]);
      setVotes(Array.isArray(votesData) ? votesData : []);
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

  function getCandidate(candidateId: string) {
    return candidates.find((c) => String(c.id) === String(candidateId));
  }

  function getCandidateName(candidateId: string) {
    return getCandidate(candidateId)?.pseudo ?? "—";
  }

  function getCategoryName(categoryId: string) {
    const cat = categories.find((c) => String(c.id) === String(categoryId));
    return cat?.name ?? "—";
  }

  // Candidats filtrés par catégorie sélectionnée (pour le select candidat)
  const filteredCandidates = categoryFilter === "all"
    ? candidates
    : candidates.filter((c) => String(c.category_id) === categoryFilter);

  const filtered = votes.filter((v) => {
    const matchSearch =
      v.phone_number.includes(search) ||
      getCandidateName(v.candidate_id).toLowerCase().includes(search.toLowerCase());
    const matchCandidate =
      candidateFilter === "all" || String(v.candidate_id) === candidateFilter;
    const candidate = getCandidate(v.candidate_id);
    const matchCategory =
      categoryFilter === "all" || (candidate && String(candidate.category_id) === categoryFilter);
    return matchSearch && matchCandidate && matchCategory;
  });

  const totalVoices = filtered.reduce((sum, v) => sum + Number(v.voice || 0), 0);
  const totalAmount = filtered.reduce((sum, v) => sum + Number(v.amount || 0), 0);
  const uniquePhones = new Set(filtered.map((v) => v.phone_number)).size;

  const [page, setPage] = useState(1);
  const { totalPages, paginate } = usePagination(filtered);
  const paginatedVotes = paginate(page);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, categoryFilter, candidateFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#09090b]">Gestion des Votes</h1>
        <p className="text-sm text-[#71717a] mt-1">Surveiller les votes de la plateforme</p>
      </div>

      {/* Stats */}
      <div className={`grid grid-cols-1 gap-4 ${superAdmin ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-blue-50">
            <Vote className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{filtered.length}</p>
            <p className="text-sm text-[#71717a]">Total Votes</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-emerald-50">
            <TrendingUp className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{totalVoices}</p>
            <p className="text-sm text-[#71717a]">Total Voix</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-amber-50">
            <Banknote className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{totalAmount.toLocaleString("fr-FR")} F</p>
            <p className="text-sm text-[#71717a]">Montant Total</p>
          </div>
        </div>
        {superAdmin && (
          <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
            <div className="rounded-full p-3 bg-pink-50">
              <Phone className="h-5 w-5 text-pink-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-[#09090b]">{uniquePhones}</p>
              <p className="text-sm text-[#71717a]">Numéros Uniques</p>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[250px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
          <input
            type="text"
            placeholder={superAdmin ? "Rechercher par téléphone ou candidat..." : "Rechercher par candidat..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#e5e5e5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setCandidateFilter("all"); }}
          className="rounded-lg border border-[#e5e5e5] bg-white px-4 py-2.5 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
          ))}
        </select>
        <select
          value={candidateFilter}
          onChange={(e) => setCandidateFilter(e.target.value)}
          className="rounded-lg border border-[#e5e5e5] bg-white px-4 py-2.5 text-sm text-[#09090b] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
        >
          <option value="all">Tous les candidats</option>
          {filteredCandidates.map((c) => (
            <option key={c.id} value={String(c.id)}>{c.pseudo}</option>
          ))}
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
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#f4f4f5] text-left">
                  <th className="px-5 py-3 font-medium text-[#a1a1aa] w-12">#</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Candidat</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Catégorie</th>
                  {superAdmin && <th className="px-5 py-3 font-medium text-[#a1a1aa]">Téléphone</th>}
                  <th className="px-5 py-3 font-medium text-[#a1a1aa] text-right">Voix</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa] text-right">Montant</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Statut</th>
                  <th className="px-5 py-3 font-medium text-[#a1a1aa]">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f4f5]">
                {paginatedVotes.map((v) => (
                  <tr key={v.id} className={`hover:bg-[#fafafa] transition-colors ${!v.is_active ? "opacity-60" : ""}`}>
                    <td className="px-5 py-3.5 text-[#a1a1aa]">{v.id}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {getCandidate(v.candidate_id)?.image ? (
                          <img
                            src={imageUrl(getCandidate(v.candidate_id)!.image)}
                            alt={getCandidateName(v.candidate_id)}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700">
                            {getCandidateName(v.candidate_id).charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-medium text-[#09090b]">{getCandidateName(v.candidate_id)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-full bg-[#f4f4f5] px-2.5 py-0.5 text-xs font-medium text-[#71717a]">
                        {getCategoryName(getCandidate(v.candidate_id)?.category_id ?? "")}
                      </span>
                    </td>
                    {superAdmin && <td className="px-5 py-3.5 text-[#71717a]">{v.phone_number}</td>}
                    <td className="px-5 py-3.5 text-right font-semibold text-[#09090b]">{v.voice}</td>
                    <td className="px-5 py-3.5 text-right font-medium text-emerald-600">
                      {Number(v.amount).toLocaleString("fr-FR")} F
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        v.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${v.is_active ? "bg-emerald-500" : "bg-red-500"}`} />
                        {v.is_active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#a1a1aa]">{formatDate(v.created_at)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={superAdmin ? 8 : 7} className="px-5 py-10 text-center text-[#a1a1aa]">
                      Aucun vote trouvé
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
    </div>
  );
}
