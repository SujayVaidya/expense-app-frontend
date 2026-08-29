import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MoreHorizontalIcon, PlusIcon, WalletIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { JsonImportExport } from '@/components/shared/JsonImportExport';
import { AccountFormDialog } from '@/components/accounts/AccountFormDialog';
import { useAccounts, useCreateAccount, useDeactivateAccount } from '@/hooks/useAccounts';
import { ACCOUNT_IMPORT_TEMPLATE, parseAccountRow } from '@/lib/importSchemas';
import { formatMoney } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Account } from '@/types/api';

const ACCOUNT_TYPE_LABEL: Record<Account['type'], string> = {
  BANK: 'Bank',
  CREDIT_CARD: 'Credit Card',
  CASH: 'Cash',
  LOAN: 'Loan',
  INVESTMENT: 'Investment',
};

export default function AccountsPage() {
  const { data: accounts, isLoading, isError, error, refetch } = useAccounts();
  const deactivateAccount = useDeactivateAccount();
  const createAccount = useCreateAccount();

  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | undefined>(undefined);
  const [deactivatingAccount, setDeactivatingAccount] = useState<Account | undefined>(undefined);

  function openCreateDialog() {
    setEditingAccount(undefined);
    setFormOpen(true);
  }

  function openEditDialog(account: Account) {
    setEditingAccount(account);
    setFormOpen(true);
  }

  async function confirmDeactivate() {
    if (!deactivatingAccount) return;
    try {
      await deactivateAccount.mutateAsync(deactivatingAccount.id);
      toast.success(`${deactivatingAccount.name} deactivated`);
      setDeactivatingAccount(undefined);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  // Manual (non-loan, non-credit-card) accounts — those have their own dedicated pages/forms.
  const manualAccounts = accounts?.filter((a) => a.type !== 'CREDIT_CARD' && a.type !== 'LOAN');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Accounts</h1>
          <p className="text-sm text-muted-foreground">Bank, cash, and investment accounts.</p>
        </div>
        <div className="flex gap-2">
          <JsonImportExport
            entityLabelPlural="accounts"
            template={ACCOUNT_IMPORT_TEMPLATE}
            importRow={async (row) => {
              const payload = parseAccountRow(row);
              await createAccount.mutateAsync(payload);
              return payload.name;
            }}
          />
          <Button onClick={openCreateDialog}>
            <PlusIcon />
            Add account
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {isLoading && (
          <div className="p-4">
            <LoadingState />
          </div>
        )}
        {isError && (
          <div className="p-4">
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        )}
        {!isLoading && !isError && manualAccounts && manualAccounts.length === 0 && (
          <div className="p-4">
            <EmptyState
              icon={WalletIcon}
              title="No accounts yet"
              description="Add a bank, cash, or investment account to start tracking transactions."
              action={
                <Button size="sm" onClick={openCreateDialog}>
                  <PlusIcon />
                  Add account
                </Button>
              }
            />
          </div>
        )}
        {!isLoading && !isError && manualAccounts && manualAccounts.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Institution</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {manualAccounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">
                    <Link to={`/accounts/${account.id}`} className="hover:underline">
                      {account.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{ACCOUNT_TYPE_LABEL[account.type]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {account.institution ?? '—'}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatMoney(account.currentBalance)}
                  </TableCell>
                  <TableCell>
                    {account.isActive ? (
                      <Badge variant="secondary">Active</Badge>
                    ) : (
                      <Badge variant="outline">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontalIcon className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditDialog(account)}>
                          Edit
                        </DropdownMenuItem>
                        {account.isActive && (
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeactivatingAccount(account)}
                          >
                            Deactivate
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <AccountFormDialog open={formOpen} onOpenChange={setFormOpen} account={editingAccount} />

      <ConfirmDialog
        open={!!deactivatingAccount}
        onOpenChange={(open) => !open && setDeactivatingAccount(undefined)}
        title="Deactivate account?"
        description={`${deactivatingAccount?.name ?? 'This account'} will be hidden from active views, but its transaction history is preserved.`}
        confirmLabel="Deactivate"
        isConfirming={deactivateAccount.isPending}
        onConfirm={confirmDeactivate}
      />
    </div>
  );
}
