'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  Building2,
  FileText,
  CreditCard,
  Repeat,
  Smartphone,
  LayoutTemplate,
  Globe,
  ScrollText,
  Activity,
  Webhook,
  HardDrive,
  Shield,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/conversations', label: 'Conversations', icon: MessageSquare },
  { href: '/admin/clients', label: 'Clients', icon: Users },
  { href: '/admin/organizations', label: 'Entreprises', icon: Building2 },
  { href: '/admin/invoices', label: 'Factures', icon: FileText },
  { href: '/admin/payments', label: 'Paiements', icon: CreditCard },
  { href: '/admin/subscriptions', label: 'Abonnements', icon: Repeat },
  { href: '/admin/whatsapp', label: 'WhatsApp', icon: Smartphone },
  { href: '/admin/templates', label: 'Templates', icon: LayoutTemplate },
  { href: '/admin/globe', label: 'Globe', icon: Globe },
  { href: '/admin/logs', label: 'Logs', icon: ScrollText },
  { href: '/admin/monitoring', label: 'Monitoring', icon: Activity },
  { href: '/admin/webhooks', label: 'Webhooks', icon: Webhook },
  { href: '/admin/storage', label: 'Storage', icon: HardDrive },
  { href: '/admin/audit', label: 'Audit', icon: Shield },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-64 flex-col border-r border-gray-100 bg-navy-900 text-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
        <Image
          src="/brand/logo.png"
          alt=""
          width={32}
          height={32}
          className="h-8 w-8 object-contain"
        />
        <div>
          <p className="text-sm font-semibold tracking-tight">
            <span className="text-wa">Whats</span>Invoice
          </p>
          <p className="text-xs text-white/60">Administration</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-white/70 hover:bg-white/10 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
