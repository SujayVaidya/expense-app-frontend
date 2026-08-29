import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LandmarkIcon, PlusIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { JsonImportExport } from '@/components/shared/JsonImportExport';
import { LoanFormDialog } from '@/components/loans/LoanFormDialog';
import { useCreateLoan, useLoans } from '@/hooks/useLoans';
import { LOAN_IMPORT_TEMPLATE, parseLoanRow } from '@/lib/importSchemas';
import { formatMoney } from '@/lib/money';

export default function LoansPage() {
  const { data: loans, isLoading, isError, error, refetch } = useLoans();
  const createLoan = useCreateLoan();
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Loans</h1>
          <p className="text-sm text-muted-foreground">Principal, EMI, and payoff progress.</p>
        </div>
        <div className="flex gap-2">
          <JsonImportExport
            entityLabelPlural="loans"
            template={LOAN_IMPORT_TEMPLATE}
            importRow={async (row) => {
              const payload = parseLoanRow(row);
              await createLoan.mutateAsync(payload);
              return payload.name;
            }}
          />
          <Button onClick={() => setFormOpen(true)}>
            <PlusIcon />
            Add loan
          </Button>
        </div>
      </div>

      {isLoading && <LoadingState rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && loans?.length === 0 && (
        <EmptyState
          icon={LandmarkIcon}
          title="No loans yet"
          description="Add a loan to track EMI, remaining principal, and payoff date."
          action={
            <Button size="sm" onClick={() => setFormOpen(true)}>
              <PlusIcon />
              Add loan
            </Button>
          }
        />
      )}

      {!isLoading && !isError && loans && loans.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loans.map((loan) => {
            const progressPercent =
              Number(loan.originalPrincipal) > 0
                ? 100 -
                  (Number(loan.snapshot.currentPrincipal) / Number(loan.originalPrincipal)) * 100
                : 0;
            return (
              <Link key={loan.id} to={`/loans/${loan.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardHeader>
                    <CardTitle className="text-foreground">{loan.account.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-2xl font-semibold tabular-nums">
                        {formatMoney(loan.snapshot.currentPrincipal)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        of {formatMoney(loan.originalPrincipal)} original principal
                      </p>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-positive"
                        style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>EMI {formatMoney(loan.emiAmount)}</span>
                      <span>{loan.snapshot.remainingTenureMonths} months left</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <LoanFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
