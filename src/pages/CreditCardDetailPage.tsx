import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, ArrowLeftRightIcon, PencilIcon, PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { UtilizationMeter } from '@/components/credit-cards/UtilizationMeter';
import { CreditCardFormDialog } from '@/components/credit-cards/CreditCardFormDialog';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { TransactionFormDialog } from '@/components/transactions/TransactionFormDialog';
import { useCreditCard } from '@/hooks/useCreditCards';
import { useCategories } from '@/hooks/useCategories';
import { useDeleteTransaction, useTransactions } from '@/hooks/useTransactions';
import { formatMoney } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Transaction } from '@/types/api';

export default function CreditCardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: card, isLoading, isError, error, refetch } = useCreditCard(id);
  const { data: categories } = useCategories();
  const { data: result } = useTransactions({ accountId: card?.accountId, page: 1, pageSize: 50 });
  const deleteTransaction = useDeleteTransaction();

  const [editOpen, setEditOpen] = useState(false);
  const [txFormOpen, setTxFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | undefined>(
    undefined,
  );

  const categoriesById = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );
  const accountsById = useMemo(
    () => (card ? new Map([[card.account.id, card.account]]) : new Map()),
    [card],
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

  if (isLoading) return <LoadingState rows={3} />;
  if (isError || !card) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/credit-cards"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-3.5" />
          Credit Cards
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            {card.account.name}
            {card.snapshot.isOverLimit && <Badge variant="destructive">Over limit</Badge>}
          </h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <PencilIcon />
              Edit
            </Button>
            <Button
              onClick={() => {
                setEditingTransaction(undefined);
                setTxFormOpen(true);
              }}
            >
              <PlusIcon />
              Add transaction
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {formatMoney(card.snapshot.outstanding)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Credit limit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {formatMoney(card.snapshot.creditLimit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Available credit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {formatMoney(card.snapshot.availableCredit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Due date</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">Day {card.paymentDueDate}</p>
            <p className="text-xs text-muted-foreground">Statement on day {card.statementDate}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Utilization</CardTitle>
        </CardHeader>
        <CardContent>
          <UtilizationMeter percent={card.snapshot.utilizationPercent} />
          <p className="mt-2 text-sm text-muted-foreground">
            {card.snapshot.utilizationPercent.toFixed(1)}% of your credit limit is in use.
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        {result?.items.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={ArrowLeftRightIcon} title="No transactions on this card yet" />
          </div>
        ) : (
          result && (
            <TransactionTable
              transactions={result.items}
              accountsById={accountsById}
              categoriesById={categoriesById}
              showAccountColumn={false}
              onEdit={(t) => {
                setEditingTransaction(t);
                setTxFormOpen(true);
              }}
              onDelete={setDeletingTransaction}
            />
          )
        )}
      </Card>

      <CreditCardFormDialog open={editOpen} onOpenChange={setEditOpen} creditCard={card} />
      <TransactionFormDialog
        open={txFormOpen}
        onOpenChange={setTxFormOpen}
        transaction={editingTransaction}
        defaultAccountId={card.accountId}
      />
      <ConfirmDialog
        open={!!deletingTransaction}
        onOpenChange={(open) => !open && setDeletingTransaction(undefined)}
        title="Delete transaction?"
        description="This cannot be undone."
        confirmLabel="Delete"
        isConfirming={deleteTransaction.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
