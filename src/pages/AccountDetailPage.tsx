import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, ArrowLeftRightIcon, PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { TransactionFormDialog } from '@/components/transactions/TransactionFormDialog';
import { useAccount } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { useDeleteTransaction, useTransactions } from '@/hooks/useTransactions';
import { formatMoney } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Transaction } from '@/types/api';

export default function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: account,
    isLoading: isAccountLoading,
    isError: isAccountError,
    error: accountError,
    refetch: refetchAccount,
  } = useAccount(id);
  const { data: categories } = useCategories();
  const {
    data: result,
    isLoading: isTxLoading,
    isError: isTxError,
    error: txError,
    refetch: refetchTx,
  } = useTransactions({ accountId: id, page: 1, pageSize: 50 });
  const deleteTransaction = useDeleteTransaction();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | undefined>(
    undefined,
  );

  const categoriesById = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );
  const accountsById = useMemo(
    () => (account ? new Map([[account.id, account]]) : new Map()),
    [account],
  );

  async function confirmDelete() {
    if (!deletingTransaction) return;
    try {
      await deleteTransaction.mutateAsync(deletingTransaction.id);
      toast.success('Transaction deleted');
      setDeletingTransaction(undefined);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  if (isAccountLoading) {
    return <LoadingState rows={3} />;
  }
  if (isAccountError || !account) {
    return <ErrorState error={accountError} onRetry={() => refetchAccount()} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/accounts"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-3.5" />
          Accounts
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold">
              {account.name}
              {!account.isActive && <Badge variant="outline">Inactive</Badge>}
            </h1>
            <p className="text-sm text-muted-foreground">
              {account.institution ?? 'No institution'} · {account.currency}
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingTransaction(undefined);
              setFormOpen(true);
            }}
            disabled={!account.isActive}
          >
            <PlusIcon />
            Add transaction
          </Button>
        </div>
      </div>

      <Card className="max-w-xs">
        <CardHeader>
          <CardTitle>Current balance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold tabular-nums">
            {formatMoney(account.currentBalance)}
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        {isTxLoading && (
          <div className="p-4">
            <LoadingState />
          </div>
        )}
        {isTxError && (
          <div className="p-4">
            <ErrorState error={txError} onRetry={() => refetchTx()} />
          </div>
        )}
        {!isTxLoading && !isTxError && result?.items.length === 0 && (
          <div className="p-4">
            <EmptyState
              icon={ArrowLeftRightIcon}
              title="No transactions on this account yet"
              action={
                account.isActive && (
                  <Button size="sm" onClick={() => setFormOpen(true)}>
                    <PlusIcon />
                    Add transaction
                  </Button>
                )
              }
            />
          </div>
        )}
        {!isTxLoading && !isTxError && result && result.items.length > 0 && (
          <TransactionTable
            transactions={result.items}
            accountsById={accountsById}
            categoriesById={categoriesById}
            showAccountColumn={false}
            onEdit={(t) => {
              setEditingTransaction(t);
              setFormOpen(true);
            }}
            onDelete={setDeletingTransaction}
          />
        )}
      </Card>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        transaction={editingTransaction}
        defaultAccountId={account.id}
      />

      <ConfirmDialog
        open={!!deletingTransaction}
        onOpenChange={(open) => !open && setDeletingTransaction(undefined)}
        title="Delete transaction?"
        description={
          deletingTransaction?.type === 'TRANSFER'
            ? 'This will remove both legs of the transfer. This cannot be undone.'
            : 'This cannot be undone.'
        }
        confirmLabel="Delete"
        isConfirming={deleteTransaction.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
