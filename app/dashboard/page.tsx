"use client";

import {
  Users,
  FolderOpen,
  UserCheck,
  Vote,
  Trophy,
  Banknote,
  Phone,
  TrendingUp,
  Loader2,
  Percent,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { getAllVotes, type Vote as VoteType } from "@/lib/services/votes";
import { getAllCandidates, type Candidate } from "@/lib/services/candidates";
import { getAllCategories, type Category } from "@/lib/services/categories";
import { isSuperAdmin } from "@/lib/services/auth";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function imageUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${BASE_URL}/${path}`;
}

export default function DashboardPage() {
  const [votes, setVotes] = useState<VoteType[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [v, c, cat] = await Promise.all([
        getAllVotes(),
        getAllCandidates(),
        getAllCategories(),
      ]);
      setVotes(Array.isArray(v) ? v : []);
      setCandidates(Array.isArray(c) ? c : []);
      setCategories(Array.isArray(cat) ? cat : []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Stats
  const totalVoices = votes.reduce((sum, v) => sum + Number(v.voice || 0), 0);
  const totalAmount = votes.reduce((sum, v) => sum + Number(v.amount || 0), 0);
  const uniquePhones = new Set(votes.map((v) => v.phone_number)).size;

  const today = new Date().toDateString();
  const votesToday = votes.filter((v) => new Date(v.created_at).toDateString() === today);
  const voicesToday = votesToday.reduce((sum, v) => sum + Number(v.voice || 0), 0);

  const avgPerVote = votes.length > 0 ? Math.round(totalAmount / votes.length) : 0;
  const redevance = Math.round(totalAmount * 0.3);

  const stats = [
    { label: "Candidats", value: candidates.length, icon: UserCheck, iconColor: "text-emerald-500", iconBg: "bg-emerald-50" },
    { label: "Catégories", value: categories.length, icon: FolderOpen, iconColor: "text-violet-500", iconBg: "bg-violet-50" },
    { label: "Total Voix", value: totalVoices.toLocaleString("fr-FR"), icon: Vote, iconColor: "text-blue-500", iconBg: "bg-blue-50" },
    { label: "Votants", value: uniquePhones, icon: Users, iconColor: "text-cyan-500", iconBg: "bg-cyan-50" },
    { label: "Montant Total", value: `${totalAmount.toLocaleString("fr-FR")} F`, icon: Banknote, iconColor: "text-emerald-500", iconBg: "bg-emerald-50" },
    ...(isSuperAdmin() ? [{ label: "Redevance (30%)", value: `${redevance.toLocaleString("fr-FR")} F`, icon: Percent, iconColor: "text-red-500", iconBg: "bg-red-50" }] : []),
    { label: "Voix Aujourd'hui", value: voicesToday, icon: TrendingUp, iconColor: "text-orange-500", iconBg: "bg-orange-50" },
    { label: "Numéros Uniques", value: uniquePhones, icon: Phone, iconColor: "text-pink-500", iconBg: "bg-pink-50" },
    { label: "Revenu Moyen / Vote", value: `${avgPerVote.toLocaleString("fr-FR")} F`, icon: Banknote, iconColor: "text-amber-500", iconBg: "bg-amber-50" },
  ];

  // Top candidates
  const topCandidates = candidates
    .map((c) => {
      const candidateVotes = votes.filter((v) => String(v.candidate_id) === String(c.id));
      const totalV = candidateVotes.reduce((sum, v) => sum + Number(v.voice || 0), 0);
      const totalA = candidateVotes.reduce((sum, v) => sum + Number(v.amount || 0), 0);
      const cat = categories.find((cat) => String(cat.id) === String(c.category_id));
      return { candidate: c, voices: totalV, amount: totalA, category: cat?.name ?? "—" };
    })
    .sort((a, b) => b.voices - a.voices)
    .slice(0, 5);

  // Top categories
  const topCategories = categories
    .map((cat) => {
      const catCandidates = candidates.filter((c) => String(c.category_id) === String(cat.id));
      const catVotes = votes.filter((v) =>
        catCandidates.some((c) => String(c.id) === String(v.candidate_id))
      );
      const totalV = catVotes.reduce((sum, v) => sum + Number(v.voice || 0), 0);
      const totalA = catVotes.reduce((sum, v) => sum + Number(v.amount || 0), 0);
      return { category: cat, candidateCount: catCandidates.length, voices: totalV, amount: totalA };
    })
    .sort((a, b) => b.voices - a.voices);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <span className="ml-2 text-sm text-[#71717a]">Chargement...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-[#09090b]">Tableau de Bord</h1>
        <p className="text-sm text-[#71717a] mt-1">
          Bienvenue ! Voici un aperçu de l&apos;activité sur la plateforme de voting.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5"
          >
            <div className={`rounded-full p-3 ${stat.iconBg}`}>
              <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-[#09090b]">{stat.value}</p>
              <p className="text-sm text-[#71717a]">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Candidates */}
        <div className="rounded-xl border border-[#e5e5e5] bg-white">
          <div className="flex items-center justify-between border-b border-[#e5e5e5] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#09090b]">Top Candidats</h2>
              <p className="text-xs text-[#a1a1aa]">Par nombre de voix</p>
            </div>
            <Trophy className="h-5 w-5 text-[#d4d4d8]" />
          </div>
          <div className="divide-y divide-[#f4f4f5]">
            {/* Table header */}
            <div className="grid grid-cols-[32px_1fr_1fr_80px_100px] gap-2 px-5 py-2.5 text-xs font-medium text-[#a1a1aa]">
              <span />
              <span>Candidat</span>
              <span>Catégorie</span>
              <span className="text-right">Voix</span>
              <span className="text-right">Montant</span>
            </div>
            {topCandidates.map((c, idx) => (
              <div
                key={c.candidate.id}
                className="grid grid-cols-[32px_1fr_1fr_80px_100px] gap-2 px-5 py-3 text-sm items-center"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f4f4f5] text-xs font-semibold text-[#71717a]">
                  {idx + 1}
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  {c.candidate.image ? (
                    <img src={imageUrl(c.candidate.image)} alt={c.candidate.pseudo} className="h-7 w-7 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700 shrink-0">
                      {c.candidate.pseudo.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="font-medium text-[#09090b] truncate">{c.candidate.pseudo}</span>
                </div>
                <span className="text-[#71717a]">{c.category}</span>
                <span className="text-right font-semibold text-[#09090b]">{c.voices}</span>
                <span className="text-right text-emerald-600 font-medium">
                  {c.amount.toLocaleString("fr-FR")} F
                </span>
              </div>
            ))}
            {topCandidates.length === 0 && (
              <div className="px-5 py-10 text-center text-[#a1a1aa] text-sm">Aucun vote enregistré</div>
            )}
          </div>
        </div>

        {/* Top Categories */}
        <div className="rounded-xl border border-[#e5e5e5] bg-white">
          <div className="flex items-center justify-between border-b border-[#e5e5e5] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#09090b]">Top Catégories</h2>
              <p className="text-xs text-[#a1a1aa]">Par montant collecté</p>
            </div>
            <FolderOpen className="h-5 w-5 text-[#d4d4d8]" />
          </div>
          <div className="divide-y divide-[#f4f4f5]">
            {/* Table header */}
            <div className="grid grid-cols-[32px_1fr_90px_80px_100px] gap-2 px-5 py-2.5 text-xs font-medium text-[#a1a1aa]">
              <span />
              <span>Catégorie</span>
              <span className="text-right">Candidats</span>
              <span className="text-right">Voix</span>
              <span className="text-right">Total Collecté</span>
            </div>
            {topCategories.map((cat, idx) => (
              <div
                key={cat.category.id}
                className="grid grid-cols-[32px_1fr_90px_80px_100px] gap-2 px-5 py-3 text-sm items-center"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f4f4f5] text-xs font-semibold text-[#71717a]">
                  {idx + 1}
                </span>
                <span className="font-medium text-[#09090b]">{cat.category.name}</span>
                <span className="text-right text-[#71717a]">{cat.candidateCount}</span>
                <span className="text-right font-semibold text-[#09090b]">{cat.voices}</span>
                <span className="text-right text-emerald-600 font-medium">
                  {cat.amount.toLocaleString("fr-FR")} F
                </span>
              </div>
            ))}
            {topCategories.length === 0 && (
              <div className="px-5 py-10 text-center text-[#a1a1aa] text-sm">Aucune catégorie</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
