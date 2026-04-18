"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  Trophy,
  Vote,
  Settings,
  ShieldCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { clearSession } from "@/lib/services/auth";
import ConfirmModal from "@/components/confirm-modal";

const menuItems = [
  { label: "Tableau de bord", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Résultats", icon: Trophy, href: "/dashboard/resultats" },
  { label: "Candidats", icon: Users, href: "/dashboard/utilisateurs" },
  { label: "Votes", icon: Vote, href: "/dashboard/votes" },
  { label: "Catégories", icon: FolderOpen, href: "/dashboard/categories" },
  { label: "Administrateurs", icon: ShieldCheck, href: "/dashboard/admins" },
  { label: "Configurations", icon: Settings, href: "/dashboard/configurations" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  function handleLogout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <>
      <aside
        className={`flex flex-col h-screen bg-[#0f0f0f] border-r border-[#1f1f1f] transition-all duration-300 ${
          collapsed ? "w-[72px]" : "w-[240px]"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-[#1f1f1f]">
          <Image
            src="/logo.png"
            alt="Logo"
            width={48}
            height={32}
            style={{ borderRadius: 5 }}
            className="shrink-0 object-cover"
          />
          {!collapsed && (
            <span className="text-base font-semibold text-white tracking-tight">
              Voting Admin
            </span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {menuItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-600/15 text-emerald-400"
                    : "text-[#a1a1aa] hover:bg-[#1a1a1a] hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-[#1f1f1f] px-3 py-3 space-y-1">
          {/* Logout */}
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors w-full ${
              collapsed ? "justify-center" : ""
            }`}
            title={collapsed ? "Déconnexion" : undefined}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Déconnexion</span>}
          </button>

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#a1a1aa] hover:bg-[#1a1a1a] hover:text-white transition-colors w-full"
          >
            {collapsed ? (
              <ChevronRight className="h-[18px] w-[18px] shrink-0" />
            ) : (
              <>
                <ChevronLeft className="h-[18px] w-[18px] shrink-0" />
                <span>Réduire</span>
              </>
            )}
          </button>
        </div>
      </aside>

      <ConfirmModal
        open={showLogoutConfirm}
        type="danger"
        title="Déconnexion"
        message="Êtes-vous sûr de vouloir vous déconnecter ?"
        confirmLabel="Se déconnecter"
        onConfirm={async () => handleLogout()}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </>
  );
}
