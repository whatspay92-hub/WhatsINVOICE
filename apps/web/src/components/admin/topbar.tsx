'use client';

import { Bell, Moon, Search, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface AdminTopbarProps {
  userEmail?: string;
}

export function AdminTopbar({ userEmail }: AdminTopbarProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-100 bg-white px-6">
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Rechercher..."
          className="pl-10"
          aria-label="Rechercher"
        />
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Thème" title="Thème (bientôt)">
          <Moon className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>
        <div className="ml-2 flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-white">
            <User className="h-4 w-4" />
          </div>
          <span className="hidden text-sm text-gray-700 sm:inline">{userEmail ?? 'Admin'}</span>
        </div>
      </div>
    </header>
  );
}
