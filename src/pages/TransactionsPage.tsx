import { useMemo, useState } from 'react';
import { ArrowLeftRightIcon, PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { JsonImportExport } from '@/components/shared/JsonImportExport';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { TransactionFormDialog } from '@/components/transactions/TransactionFormDialog';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { useLoans } from '@/hooks/useLoans';
import {
  useCreateTransaction,
  useDeleteTransaction,
  useTransactions,
  type TransactionFilters,
} from '@/hooks/useTransactions';
import { parseTransactionRow, TRANSACTION_IMPORT_TEMPLATE } from '@/lib/importSchemas';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Transaction, TransactionType } from '@/types/api';

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'INCOME', label: 'Income' },
  { value: 'EXPENSE', label: 'Expense' },
  { value: 'REFUND', label: 'Refund' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'DEBT_PAYMENT', label: 'Debt payment' },
];

const ALL = '__all__';

export default function TransactionsPage() {
  const [filters, setFilters] = useState<TransactionFilters>({ page: 1, pageSize: 25 });
  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | undefined>(
    undefined,
  );

  const { data: accounts } = useAccounts();
  const { data: categories } = useCategories();
  const { data: loans } = useLoans();
  const { data: result, isLoading, isError, error, refetch } = useTransactions(filters);
  const deleteTransaction = useDeleteTransaction();
  const createTransaction = useCreateTransaction();

  const accountsById = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a])), [accounts]);
  const categoriesById = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );

  function updateFilter<K extends keyof TransactionFilters>(key: K, value: TransactionFilters[K]) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  function openCreateDialog() {
    setEditingTransaction(undefined);
    setFormOpen(true);
  }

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

  const hasResults = (result?.items.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Transactions</h1>
          <p className="text-sm text-muted-foreground">
            Every income, expense, transfer, refund, and debt payment.
          </p>
        </div>
        <div className="flex gap-2">
          <JsonImportExport
            entityLabelPlural="transactions"
            template={TRANSACTION_IMPORT_TEMPLATE}
            importRow={async (row) => {
              const payload = parseTransactionRow(row, {
                accounts: accounts ?? [],
                categories: categories ?? [],
                loans: loans ?? [],
              });
              await createTransaction.mutateAsync(payload);
              return `${payload.type} — ${payload.description ?? payload.amount}`;
            }}
          />
          <Button onClick={openCreateDialog}>
            <PlusIcon />
            Add transaction
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            placeholder="Search description/merchant…"
            defaultValue={filters.search ?? ''}
            onChange={(e) => updateFilter('search', e.target.value || undefined)}
          />
          <Select
            value={filters.accountId ?? ALL}
            onValueChange={(v) => updateFilter('accountId', v === ALL ? undefined : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All accounts</SelectItem>
              {(accounts ?? []).map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filters.categoryId ?? ALL}
            onValueChange={(v) => updateFilter('categoryId', v === ALL ? undefined : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {(categories ?? []).map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filters.type ?? ALL}
            onValueChange={(v) =>
              updateFilter('type', v === ALL ? undefined : (v as TransactionType))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All types</SelectItem>
              {TYPE_OPTIONS.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="date"
              aria-label="From date"
              value={filters.dateFrom?.slice(0, 10) ?? ''}
              onChange={(e) =>
                updateFilter(
                  'dateFrom',
                  e.target.value ? new Date(e.target.value).toISOString() : undefined,
                )
              }
            />
            <Input
              type="date"
              aria-label="To date"
              value={filters.dateTo?.slice(0, 10) ?? ''}
              onChange={(e) =>
                updateFilter(
                  'dateTo',
                  e.target.value ? new Date(e.target.value).toISOString() : undefined,
                )
              }
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isLoading && (
          <div className="p-4">
            <LoadingState rows={6} />
          </div>
        )}
        {isError && (
          <div className="p-4">
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        )}
        {!isLoading && !isError && !hasResults && (
          <div className="p-4">
            <EmptyState
              icon={ArrowLeftRightIcon}
              title="No transactions found"
              description="Try adjusting your filters, or add your first transaction."
              action={
                <Button size="sm" onClick={openCreateDialog}>
                  <PlusIcon />
                  Add transaction
                </Button>
              }
            />
          </div>
        )}
        {!isLoading && !isError && hasResults && result && (
          <>
            <TransactionTable
              transactions={result.items}
              accountsById={accountsById}
              categoriesById={categoriesById}
              onEdit={(t) => {
                setEditingTransaction(t);
                setFormOpen(true);
              }}
              onDelete={setDeletingTransaction}
            />
            <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
              <span>
                {result.totalItems} transaction{result.totalItems === 1 ? '' : 's'} · page{' '}
                {result.page} of {result.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={result.page <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={result.page >= result.totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        transaction={editingTransaction}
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
