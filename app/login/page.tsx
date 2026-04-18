"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAdmin, saveSession, type Admin } from "@/lib/services/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = await loginAdmin(email, password);
      console.log("Login response:", JSON.stringify(data, null, 2));

      const token = data.token;
      // L'admin peut être dans data.admin, data.user, ou directement dans data
      const admin = (data.admin ?? data.user ?? data) as Admin;

      saveSession(token, admin);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Identifiants incorrects");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090b] px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo & Title */}
        <div className="flex flex-col items-center space-y-4">
          <Image
            src="/logo.png"
            alt="Logo"
            width={200}
            height={133}
            className="rounded-[10px]"
            priority
          />
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Voting Admin
          </h1>
        </div>

        {/* Login Card */}
        <div className="rounded-xl border border-[#27272a] bg-[#18181b] p-8 shadow-lg">
          <div className="mb-6 space-y-1 text-center">
            <h2 className="text-xl font-semibold text-white">Connexion</h2>
            <p className="text-sm text-[#a1a1aa]">
              Connectez-vous à votre espace d&apos;administration
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-white"
              >
                Adresse email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@voting.com"
                required
                className="block w-full rounded-lg border border-[#27272a] bg-[#27272a] px-4 py-2.5 text-sm text-white placeholder:text-[#71717a] focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-white"
              >
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="block w-full rounded-lg border border-[#27272a] bg-[#27272a] px-4 py-2.5 pr-10 text-sm text-white placeholder:text-[#71717a] focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717a] hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connexion en cours...
                </>
              ) : (
                "Se Connecter"
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#71717a]">
          &copy; 2026 Voting Admin. Tous droits réservés.
        </p>
      </div>
    </div>
  );
}
