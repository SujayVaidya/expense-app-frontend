import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboardIcon,
  WalletIcon,
  ArrowLeftRightIcon,
  TagIcon,
  CreditCardIcon,
  LandmarkIcon,
  LogOutIcon,
  PlusIcon,
} from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { TransactionFormDialog } from '@/components/transactions/TransactionFormDialog';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
  { to: '/accounts', label: 'Accounts', icon: WalletIcon },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRightIcon },
  { to: '/credit-cards', label: 'Credit Cards', icon: CreditCardIcon },
  { to: '/loans', label: 'Loans', icon: LandmarkIcon },
  { to: '/categories', label: 'Categories', icon: TagIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-muted/20">
      <aside className="hidden w-60 shrink-0 border-r bg-background md:flex md:flex-col">
        <div className="flex h-14 items-center border-b px-5">
          <span className="text-sm font-semibold tracking-tight">Personal Finance</span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                  isActive && 'bg-accent text-accent-foreground',
                )
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t p-3">
          <div className="mb-2 truncate px-3 text-xs text-muted-foreground">
            {session?.user.email}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => signOut()}
          >
            <LogOutIcon className="size-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
          <span className="text-sm font-semibold">Personal Finance</span>
          <Button variant="ghost" size="icon" onClick={() => signOut()}>
            <LogOutIcon className="size-4" />
          </Button>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b bg-background px-2 py-1.5 md:hidden">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground',
                  isActive && 'bg-accent text-accent-foreground',
                )
              }
            >
              <Icon className="size-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>

      <Button
        size="icon"
        onClick={() => setQuickAddOpen(true)}
        aria-label="Add transaction"
        title="Add transaction"
        className="fixed right-5 bottom-5 z-40 size-14 rounded-full shadow-lg hover:shadow-xl md:right-8 md:bottom-8"
      >
        <PlusIcon className="size-6" />
      </Button>
      <TransactionFormDialog open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </div>
  );
}
