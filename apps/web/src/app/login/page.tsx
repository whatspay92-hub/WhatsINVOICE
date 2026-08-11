'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message ?? 'Identifiants invalides');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Erreur de connexion');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(37,211,102,0.22),transparent_45%),radial-gradient(ellipse_at_90%_80%,rgba(6,78,69,0.14),transparent_40%),linear-gradient(180deg,#f7faf8_0%,#ffffff_55%,#eef5f0_100%)]" />
      <div className="pointer-events-none absolute -left-16 top-24 h-64 w-64 rounded-full bg-[#25d366]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-[#064e45]/15 blur-3xl" />

      <div className="relative w-full max-w-[440px]">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#064e45] transition hover:-translate-x-0.5 hover:text-[#1ebe57]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l&apos;accueil
        </Link>

        <div className="overflow-hidden rounded-[1.75rem] border border-[#d7e4db] bg-white/90 shadow-[0_30px_60px_-28px_rgba(7,78,69,0.35)] backdrop-blur-xl">
          <div className="bg-gradient-to-b from-[#e8f8ee] to-white px-8 pb-2 pt-10 text-center">
            <div className="mx-auto mb-5 inline-flex rounded-[1.5rem] bg-white p-4 shadow-[0_16px_40px_-18px_rgba(7,78,69,0.45)]">
              <Image
                src="/brand/logo.png"
                alt="WhatsInvoice"
                width={112}
                height={112}
                className="h-24 w-24 object-contain sm:h-28 sm:w-28"
                priority
              />
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">
              <span className="text-[#1ebe57]">Whats</span>
              <span className="text-navy-900">Invoice</span>
            </h1>
            <p className="mt-2 text-sm font-medium text-[var(--gray-muted)]">
              Connexion admin — tableau de bord
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 px-8 pb-10 pt-6">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-navy-900">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gray-muted)]" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="admin@whatsinvoice.com"
                  className="h-12 w-full rounded-xl border border-[#d7e4db] bg-white pl-10 pr-4 text-sm outline-none transition focus:border-[#1ebe57] focus:ring-4 focus:ring-[#1ebe57]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-navy-900">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gray-muted)]" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  className="h-12 w-full rounded-xl border border-[#d7e4db] bg-white pl-10 pr-12 text-sm outline-none transition focus:border-[#1ebe57] focus:ring-4 focus:ring-[#1ebe57]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--gray-muted)] transition hover:bg-[#e8f8ee] hover:text-[#064e45]"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn-primary w-full !rounded-xl" disabled={loading}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--gray-muted)]">
          Accès réservé aux administrateurs WhatsInvoice
        </p>
      </div>
    </div>
  );
}
