import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, PencilIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { LoanFormDialog } from '@/components/loans/LoanFormDialog';
import { useLoan, useLoanAmortizationSchedule } from '@/hooks/useLoans';
import { formatMoney } from '@/lib/money';

export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: loan, isLoading, isError, error, refetch } = useLoan(id);
  const { data: schedule } = useLoanAmortizationSchedule(id);
  const [editOpen, setEditOpen] = useState(false);

  if (isLoading) return <LoadingState rows={3} />;
  if (isError || !loan) return <ErrorState error={error} onRetry={() => refetch()} />;

  const payoffDate = new Date(loan.snapshot.estimatedPayoffDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/loans"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-3.5" />
          Loans
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold">{loan.account.name}</h1>
            <p className="text-sm text-muted-foreground">{loan.lender}</p>
          </div>
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <PencilIcon />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Original principal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums">
              {formatMoney(loan.originalPrincipal)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Current principal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums">
              {formatMoney(loan.snapshot.currentPrincipal)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Interest rate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{Number(loan.interestRate).toFixed(2)}% p.a.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>EMI</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums">{formatMoney(loan.emiAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Remaining tenure</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{loan.snapshot.remainingTenureMonths} months</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Est. remaining interest</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold tabular-nums">
              {formatMoney(loan.snapshot.estimatedRemainingInterest)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Next payment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">Day {loan.emiDay}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Est. payoff date</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{payoffDate}</p>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        Remaining tenure, interest, and payoff date are estimates based on standard reducing-balance
        EMI math — they may not exactly match your lender's statement. See the assumptions in the
        API's financial-rules documentation.
      </p>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Amortization schedule</CardTitle>
        </CardHeader>
        {schedule && schedule.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Opening principal</TableHead>
                <TableHead className="text-right">EMI</TableHead>
                <TableHead className="text-right">Interest</TableHead>
                <TableHead className="text-right">Principal</TableHead>
                <TableHead className="text-right">Closing principal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedule.map((row) => (
                <TableRow key={row.month}>
                  <TableCell>{row.month}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.openingPrincipal)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(row.emi)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.interest)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.principal)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.closingPrincipal)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <LoanFormDialog open={editOpen} onOpenChange={setEditOpen} loan={loan} />
    </div>
  );
}
