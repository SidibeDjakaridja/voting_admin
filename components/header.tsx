"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getAdmin, type Admin } from "@/lib/services/auth";

export default function Header() {
  const [admin, setAdmin] = useState<Admin | null>(null);

  useEffect(() => {
    setAdmin(getAdmin());
  }, []);

  const initials = admin
    ? `${admin.first_name.charAt(0)}${admin.last_name.charAt(0)}`.toUpperCase()
    : "A";

  return (
    <header className="flex items-center justify-between border-b border-[#e5e5e5] bg-white px-6 py-3">
      {/* Search */}
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
        <input
          type="text"
          placeholder="Rechercher candidats, catégories, votes..."
          className="w-full rounded-lg border border-[#e5e5e5] bg-[#fafafa] py-2 pl-10 pr-4 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
        />
      </div>

      {/* Right side */}
      <Link
        href="/dashboard/profil"
        className="flex items-center gap-3 rounded-lg px-3 py-1.5 hover:bg-[#f4f4f5] transition-colors"
      >
        <div className="text-right">
          <p className="text-sm font-medium text-[#09090b]">
            {admin ? `${admin.first_name} ${admin.last_name}` : "—"}
          </p>
          <p className="text-xs text-[#71717a]">
            {admin?.email ?? "—"}
          </p>
        </div>
        <div className="h-9 w-9 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-semibold">
          {initials}
        </div>
      </Link>
    </header>
  );
}
