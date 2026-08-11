import Image from 'next/image';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  ChartNoAxesCombined,
  CheckCircle2,
  FileText,
  Lock,
  MessageCircle,
  Send,
  Shield,
  Smartphone,
  Zap,
} from 'lucide-react';
import { SESSION_COOKIE } from '@/lib/auth-session';
import { HeroVisual3D } from '@/components/landing/hero-visual-3d';

export default async function HomePage() {
  const cookieStore = await cookies();
  if (cookieStore.get(SESSION_COOKIE)) {
    redirect('/admin');
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--background)] text-navy-900">
      <header className="nav-glass fixed inset-x-0 top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-transform duration-300 hover:-translate-y-0.5"
            aria-label="WhatsInvoice"
          >
            <Image
              src="/brand/logo.png"
              alt=""
              width={56}
              height={56}
              className="h-12 w-12 object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:rotate-[-4deg] sm:h-14 sm:w-14"
              priority
            />
            <span className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              <span className="text-[#1ebe57]">Whats</span>
              <span className="text-navy-900">Invoice</span>
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <a
              href="https://wa.me/243859114113"
              className="btn-primary hidden !px-4 !py-2 !text-sm sm:inline-flex"
            >
              <MessageCircle className="h-4 w-4" />
              Ouvrir WhatsApp
            </a>
            <Link
              href="/login"
              className="rounded-full border border-[var(--border)] bg-white/90 px-4 py-2 text-sm font-semibold text-navy-900 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#1ebe57]/50 hover:shadow-md"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      <section className="relative min-h-[100svh] overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(37,211,102,0.18),transparent_50%),radial-gradient(ellipse_at_90%_20%,rgba(6,78,69,0.12),transparent_45%),linear-gradient(180deg,#f7faf8_0%,#ffffff_55%,#eef5f0_100%)]" />
        <div className="orb left-[-10%] top-[20%] h-72 w-72 bg-[#25d366]/25" />
        <div className="orb right-[-5%] top-[40%] h-80 w-80 bg-[#064e45]/15" />

        <div className="relative mx-auto grid min-h-[100svh] max-w-7xl items-center gap-12 px-5 pb-20 pt-28 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pt-24">
          <div className="max-w-xl">
            <div className="animate-rise mb-5 inline-flex items-center gap-2 rounded-full border border-[#1ebe57]/25 bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#064e45] shadow-sm backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1ebe57]" />
              Lancement officiel
            </div>

            <div className="animate-rise mb-8 flex items-center gap-4 sm:gap-5">
              <div className="relative">
                <div className="absolute inset-0 scale-110 rounded-3xl bg-[#25d366]/40 blur-xl" />
                <Image
                  src="/brand/logo.png"
                  alt="WhatsInvoice"
                  width={128}
                  height={128}
                  className="relative h-24 w-24 object-contain drop-shadow-xl sm:h-28 sm:w-28 lg:h-32 lg:w-32"
                  priority
                />
              </div>
              <div>
                <p className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
                  <span className="text-[#1ebe57]">Whats</span>
                  <span className="text-navy-900">Invoice</span>
                </p>
                <p className="mt-2 text-base font-semibold text-[var(--gray-muted)] sm:text-lg">
                  Facturez. <span className="text-[#1ebe57]">Envoyez.</span> Soyez payé.
                </p>
              </div>
            </div>

            <h1 className="animate-rise-delay font-display text-balance text-[2rem] font-extrabold leading-[1.1] tracking-tight text-navy-900 sm:text-5xl">
              La facturation ultra-simple{' '}
              <span className="bg-gradient-to-r from-[#064e45] to-[#1ebe57] bg-clip-text text-transparent">
                dans WhatsApp
              </span>
            </h1>

            <p className="animate-rise-delay-2 mt-5 max-w-md text-base leading-relaxed text-[var(--gray-muted)] sm:text-lg">
              Créez, envoyez et encaissez vos factures 100&nbsp;% depuis WhatsApp. Aucune app à
              installer pour vos clients.
            </p>

            <div className="animate-rise-delay-2 mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="https://wa.me/243859114113" className="btn-primary">
                Commencer sur WhatsApp
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </a>
              <a href="#comment-ca-marche" className="btn-ghost">
                Voir le parcours
              </a>
            </div>

            <p className="animate-rise-delay-2 mt-6 text-xs font-medium text-[var(--gray-muted)]">
              Mobile Money · MTN · Orange · Airtel · Carte
            </p>
          </div>

          <HeroVisual3D />
        </div>
      </section>

      <section id="comment-ca-marche" className="relative bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Comment ça marche ?
            </h2>
            <p className="mt-3 text-[var(--gray-muted)]">
              Quatre étapes. Tout se passe sur WhatsApp.
            </p>
          </div>

          <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" style={{ perspective: '1000px' }}>
            {[
              {
                n: '01',
                title: 'Créez',
                text: 'Décrivez la facture dans le chat. WhatsInvoice la génère instantanément.',
                icon: FileText,
              },
              {
                n: '02',
                title: 'Envoyez',
                text: 'Envoyez le PDF et le lien de paiement directement au WhatsApp du client.',
                icon: Send,
              },
              {
                n: '03',
                title: 'Le client paie',
                text: 'Mobile Money (MTN, Orange, Airtel) ou carte — sans PIN dans le bot.',
                icon: Smartphone,
              },
              {
                n: '04',
                title: 'Soyez payé',
                text: 'Notification instantanée : montant, client, référence. Facture marquée PAYÉE.',
                icon: CheckCircle2,
              },
            ].map((step) => (
              <li key={step.n} className="step-tile">
                <div className="step-icon mx-auto mb-4 lg:mx-0">
                  <step.icon className="h-6 w-6" aria-hidden />
                </div>
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#1ebe57]">
                  {step.n}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--gray-muted)]">{step.text}</p>
              </li>
            ))}
          </ol>

          <div className="media-frame mt-16">
            <Image
              src="/brand/flow-create.png"
              alt="Création de facture, envoi WhatsApp, paiement client et confirmation"
              width={1600}
              height={900}
              className="h-auto w-full object-cover transition duration-700 hover:scale-[1.02]"
            />
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[linear-gradient(145deg,#053f38_0%,#064e45_45%,#0a6b5c_100%)] py-20 text-white sm:py-24">
        <div className="orb -right-10 -top-10 h-72 w-72 bg-[#25d366]/30" />
        <div className="orb bottom-0 left-10 h-56 w-56 bg-black/20" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Pourquoi WhatsInvoice ?
            </h2>
            <p className="mt-3 text-white/75">
              Votre facturation. Votre image. Vos paiements. Tout dans WhatsApp.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Zap, title: 'Gain de temps', text: 'Facturez en quelques secondes.' },
              { icon: Shield, title: 'Paiements sécurisés', text: 'WhatsPay · 100% sécurisé.' },
              { icon: Bell, title: 'Moins d’impayés', text: 'Relances automatiques.' },
              { icon: MessageCircle, title: 'Accessible partout', text: 'Zéro app client.' },
              {
                icon: ChartNoAxesCombined,
                title: 'Plus de contrôle',
                text: 'Trésorerie en temps réel.',
              },
            ].map((item) => (
              <div key={item.title} className="value-chip">
                <item.icon className="h-7 w-7 text-[#25d366]" aria-hidden />
                <h3 className="mt-4 font-display text-sm font-bold uppercase tracking-wide">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-white/70">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--gray-soft)] py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Facturez. Envoyez.{' '}
              <span className="text-[#1ebe57]">Soyez payé.</span>
            </h2>
            <p className="mt-4 text-[var(--gray-muted)]">
              Le client paie en un clic. Vous êtes notifié dès que l’argent arrive — sans jamais
              demander de PIN Mobile Money dans le chat.
            </p>
            <ul className="mt-8 space-y-3">
              {[
                'PDF professionnel avec logo, cachet et signature',
                'Lien de paiement sécurisé Mobile Money ou carte',
                'Confirmation WhatsApp automatique à l’entreprise',
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-3 rounded-xl border border-transparent bg-white/70 px-3 py-2.5 text-sm text-navy-900 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#1ebe57]/30 hover:shadow-md"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e8f8ee] text-[#064e45]">
                    <Lock className="h-3 w-3" aria-hidden />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="scene-3d">
            <div
              className="card-3d overflow-hidden p-3"
              style={{ transform: 'rotateY(6deg) rotateX(3deg)' }}
            >
              <Image
                src="/brand/flow-payment.png"
                alt="Facture envoyée via WhatsApp puis paiement confirmé sur mobile"
                width={900}
                height={700}
                className="h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-white py-20 sm:py-24">
        <div className="orb left-1/2 top-0 h-64 w-64 -translate-x-1/2 bg-[#25d366]/20" />
        <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
          <div className="mx-auto inline-flex rounded-3xl bg-gradient-to-b from-[#e8f8ee] to-white p-5 shadow-[0_16px_40px_-20px_rgba(7,78,69,0.45)]">
            <Image
              src="/brand/logo.png"
              alt=""
              width={96}
              height={96}
              className="h-20 w-20 object-contain sm:h-24 sm:w-24"
            />
          </div>
          <h2 className="mt-7 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Lancez-vous dès aujourd’hui
          </h2>
          <p className="mt-4 text-[var(--gray-muted)]">
            Offre de lancement : abonnement WhatsInvoice à partir de 1&nbsp;USD/mois. Discutez avec
            le bot pour activer votre entreprise.
          </p>
          <a href="https://wa.me/243859114113" className="btn-primary mt-8">
            <MessageCircle className="h-5 w-5" />
            Écrire sur WhatsApp
          </a>
          <p className="mt-4 text-xs font-medium text-[var(--gray-muted)]">
            Disponible 24/7 · +243 859 114 113
          </p>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#07131f] py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/logo.png"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 object-contain"
            />
            <div>
              <p className="font-display font-bold">
                <span className="text-[#25d366]">Whats</span>Invoice
              </p>
              <p className="text-xs text-white/55">Facturez. Envoyez. Soyez payé.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
            <a
              href="mailto:support@whatsinvoice.com"
              className="transition hover:text-[#25d366]"
            >
              support@whatsinvoice.com
            </a>
            <a href="https://whatsinvoice.com" className="transition hover:text-[#25d366]">
              whatsinvoice.com
            </a>
            <Link href="/login" className="transition hover:text-[#25d366]">
              Admin
            </Link>
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-7xl px-5 text-xs text-white/40 sm:px-8">
          © {new Date().getFullYear()} WhatsInvoice. Propulsé pour l’Afrique.
        </p>
      </footer>
    </div>
  );
}
