"use client";

import { Trophy, Vote, Banknote, Users, Loader2 } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { getAllVotes, type Vote as VoteType } from "@/lib/services/votes";
import { getAllCandidates, type Candidate } from "@/lib/services/candidates";
import { getAllCategories, type Category } from "@/lib/services/categories";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function imageUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${BASE_URL}/${path}`;
}

interface CandidateResult {
  candidate: Candidate;
  totalVoices: number;
  totalAmount: number;
  voteCount: number;
  percentage: number;
}

interface CategoryResult {
  category: Category;
  candidates: CandidateResult[];
  totalVoices: number;
  totalAmount: number;
  voteCount: number;
}

const podiumColors = [
  "from-amber-400 to-amber-600",
  "from-gray-300 to-gray-400",
  "from-orange-400 to-orange-600",
];

const podiumBorders = [
  "border-amber-400",
  "border-gray-300",
  "border-orange-400",
];

const podiumHeights = ["h-24", "h-16", "h-12"];

export default function ResultatsPage() {
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [votes, setVotes] = useState<VoteType[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // Build results per category
  const categoryResults: CategoryResult[] = categories
    .filter((cat) => cat.is_active)
    .map((category) => {
      const categoryCandidates = candidates.filter(
        (c) => String(c.category_id) === String(category.id)
      );

      const candidateResults: CandidateResult[] = categoryCandidates.map((candidate) => {
        const candidateVotes = votes.filter(
          (v) => String(v.candidate_id) === String(candidate.id)
        );
        const totalVoices = candidateVotes.reduce((sum, v) => sum + Number(v.voice || 0), 0);
        const totalAmount = candidateVotes.reduce((sum, v) => sum + Number(v.amount || 0), 0);
        return {
          candidate,
          totalVoices,
          totalAmount,
          voteCount: candidateVotes.length,
          percentage: 0,
        };
      });

      const categoryTotalVoices = candidateResults.reduce((sum, c) => sum + c.totalVoices, 0);
      const categoryTotalAmount = candidateResults.reduce((sum, c) => sum + c.totalAmount, 0);
      const categoryVoteCount = candidateResults.reduce((sum, c) => sum + c.voteCount, 0);

      // Calculate percentages and sort
      candidateResults.forEach((c) => {
        c.percentage = categoryTotalVoices > 0 ? (c.totalVoices / categoryTotalVoices) * 100 : 0;
      });
      candidateResults.sort((a, b) => b.totalVoices - a.totalVoices);

      return {
        category,
        candidates: candidateResults,
        totalVoices: categoryTotalVoices,
        totalAmount: categoryTotalAmount,
        voteCount: categoryVoteCount,
      };
    })
    .sort((a, b) => b.totalVoices - a.totalVoices);

  const globalTotalVoices = categoryResults.reduce((sum, c) => sum + c.totalVoices, 0);
  const globalTotalAmount = categoryResults.reduce((sum, c) => sum + c.totalAmount, 0);
  const globalVoteCount = categoryResults.reduce((sum, c) => sum + c.voteCount, 0);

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#09090b]">Résultats en Direct</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-[#71717a]">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {globalVoteCount.toLocaleString("fr-FR")} votes exprimés au total
          </p>
        </div>
      </div>

      {/* Global Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-blue-50">
            <Vote className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{globalTotalVoices.toLocaleString("fr-FR")}</p>
            <p className="text-sm text-[#71717a]">Total Voix</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-amber-50">
            <Banknote className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{globalTotalAmount.toLocaleString("fr-FR")} F</p>
            <p className="text-sm text-[#71717a]">Montant Total</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-[#e5e5e5] bg-white p-5">
          <div className="rounded-full p-3 bg-emerald-50">
            <Users className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#09090b]">{candidates.filter((c) => c.is_active).length}</p>
            <p className="text-sm text-[#71717a]">Candidats en lice</p>
          </div>
        </div>
      </div>

      {/* Category Podium Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {categoryResults.map((catResult) => {
          const top3 = catResult.candidates.slice(0, 3);
          return (
            <button
              key={catResult.category.id}
              onClick={() =>
                setActiveCategory(activeCategory === catResult.category.id ? null : catResult.category.id)
              }
              className={`rounded-xl border bg-[#18181b] p-6 text-left transition-all hover:border-amber-500/50 ${
                activeCategory === catResult.category.id
                  ? "border-amber-500 ring-1 ring-amber-500/20"
                  : "border-[#27272a]"
              }`}
            >
              <h3 className="mb-5 text-center text-lg font-bold text-white">
                {catResult.category.name}
              </h3>

              {/* Podium */}
              <div className="flex items-end justify-center gap-3 mb-4">
                {/* 2nd place */}
                {top3[1] && (
                  <div className="flex flex-col items-center">
                    {top3[1].candidate.image ? (
                      <img src={imageUrl(top3[1].candidate.image)} alt={top3[1].candidate.pseudo} className={`mb-2 h-10 w-10 rounded-full border-2 ${podiumBorders[1]} object-cover`} />
                    ) : (
                      <div className={`mb-2 h-10 w-10 rounded-full border-2 ${podiumBorders[1]} bg-[#27272a] flex items-center justify-center text-xs font-bold text-white`}>
                        {top3[1].candidate.pseudo.charAt(0)}
                      </div>
                    )}
                    <p className="mb-1 text-[10px] text-[#a1a1aa] text-center max-w-[70px] truncate">
                      {top3[1].candidate.pseudo}
                    </p>
                    <div className={`${podiumHeights[1]} w-16 rounded-t-lg bg-gradient-to-t ${podiumColors[1]} flex items-center justify-center`}>
                      <span className="text-sm font-bold text-white">2</span>
                    </div>
                  </div>
                )}
                {/* 1st place */}
                {top3[0] && (
                  <div className="flex flex-col items-center">
                    <Trophy className="mb-1 h-5 w-5 text-amber-400" />
                    {top3[0].candidate.image ? (
                      <img src={imageUrl(top3[0].candidate.image)} alt={top3[0].candidate.pseudo} className={`mb-2 h-12 w-12 rounded-full border-2 ${podiumBorders[0]} object-cover`} />
                    ) : (
                      <div className={`mb-2 h-12 w-12 rounded-full border-2 ${podiumBorders[0]} bg-[#27272a] flex items-center justify-center text-xs font-bold text-white`}>
                        {top3[0].candidate.pseudo.charAt(0)}
                      </div>
                    )}
                    <p className="mb-1 text-[10px] text-white font-medium text-center max-w-[70px] truncate">
                      {top3[0].candidate.pseudo}
                    </p>
                    <div className={`${podiumHeights[0]} w-16 rounded-t-lg bg-gradient-to-t ${podiumColors[0]} flex items-center justify-center`}>
                      <span className="text-sm font-bold text-white">1</span>
                    </div>
                  </div>
                )}
                {/* 3rd place */}
                {top3[2] && (
                  <div className="flex flex-col items-center">
                    {top3[2].candidate.image ? (
                      <img src={imageUrl(top3[2].candidate.image)} alt={top3[2].candidate.pseudo} className={`mb-2 h-10 w-10 rounded-full border-2 ${podiumBorders[2]} object-cover`} />
                    ) : (
                      <div className={`mb-2 h-10 w-10 rounded-full border-2 ${podiumBorders[2]} bg-[#27272a] flex items-center justify-center text-xs font-bold text-white`}>
                        {top3[2].candidate.pseudo.charAt(0)}
                      </div>
                    )}
                    <p className="mb-1 text-[10px] text-[#a1a1aa] text-center max-w-[70px] truncate">
                      {top3[2].candidate.pseudo}
                    </p>
                    <div className={`${podiumHeights[2]} w-16 rounded-t-lg bg-gradient-to-t ${podiumColors[2]} flex items-center justify-center`}>
                      <span className="text-sm font-bold text-white">3</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-4 text-xs text-[#71717a]">
                <span>{catResult.totalVoices} voix</span>
                <span>·</span>
                <span>{catResult.totalAmount.toLocaleString("fr-FR")} F</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed Results per Category */}
      {categoryResults
        .filter((cat) => !activeCategory || cat.category.id === activeCategory)
        .map((catResult) => (
          <div
            key={catResult.category.id}
            className="rounded-xl border border-[#e5e5e5] bg-white overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#f4f4f5] px-5 py-4">
              <h2 className="text-base font-semibold text-[#09090b]">
                {catResult.category.name}
              </h2>
              <div className="flex items-center gap-4 text-sm text-[#a1a1aa]">
                <span>{catResult.totalVoices} voix</span>
                <span>{catResult.totalAmount.toLocaleString("fr-FR")} F</span>
              </div>
            </div>
            <div className="divide-y divide-[#f4f4f5]">
              {catResult.candidates.map((c, idx) => (
                <div key={c.candidate.id} className="flex items-center gap-4 px-5 py-3.5">
                  {/* Rank */}
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      idx === 0
                        ? "bg-amber-100 text-amber-700"
                        : idx === 1
                        ? "bg-gray-100 text-gray-700"
                        : idx === 2
                        ? "bg-orange-100 text-orange-700"
                        : "bg-[#f4f4f5] text-[#71717a]"
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {/* Avatar */}
                  {c.candidate.image ? (
                    <img src={imageUrl(c.candidate.image)} alt={c.candidate.pseudo} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700">
                      {c.candidate.pseudo.charAt(0).toUpperCase()}
                    </div>
                  )}

                  {/* Name + bar */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#09090b]">{c.candidate.pseudo}</p>
                    <div className="mt-1.5 h-2 w-full rounded-full bg-[#f4f4f5] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          idx === 0
                            ? "bg-amber-400"
                            : idx === 1
                            ? "bg-gray-400"
                            : idx === 2
                            ? "bg-orange-400"
                            : "bg-[#d4d4d8]"
                        }`}
                        style={{ width: `${c.percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Percentage */}
                  <span className="shrink-0 text-lg font-bold text-[#09090b]">
                    {c.percentage.toFixed(1)}%
                  </span>

                  {/* Voices */}
                  <span className="shrink-0 text-sm text-[#a1a1aa] w-20 text-right">
                    {c.totalVoices} voix
                  </span>

                  {/* Amount */}
                  <span className="shrink-0 text-sm font-medium text-emerald-600 w-24 text-right">
                    {c.totalAmount.toLocaleString("fr-FR")} F
                  </span>
                </div>
              ))}
              {catResult.candidates.length === 0 && (
                <div className="px-5 py-10 text-center text-[#a1a1aa]">
                  Aucun candidat dans cette catégorie
                </div>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}
