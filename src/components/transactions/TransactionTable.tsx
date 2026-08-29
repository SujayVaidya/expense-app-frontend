import { MoreHorizontalIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatMoney } from '@/lib/money';
import type { Account, Category, Transaction, TransactionType } from '@/types/api';

const TYPE_BADGE: Record<
  TransactionType,
  { label: string; variant: 'default' | 'secondary' | 'outline' | 'positive' | 'warning' }
> = {
  INCOME: { label: 'Income', variant: 'positive' },
  EXPENSE: { label: 'Expense', variant: 'outline' },
  REFUND: { label: 'Refund', variant: 'secondary' },
  TRANSFER: { label: 'Transfer', variant: 'secondary' },
  DEBT_PAYMENT: { label: 'Debt payment', variant: 'warning' },
};

function amountColor(type: TransactionType): string {
  if (type === 'INCOME' || type === 'REFUND') return 'text-positive';
  if (type === 'EXPENSE' || type === 'DEBT_PAYMENT') return 'text-destructive';
  return 'text-foreground';
}

function amountPrefix(type: TransactionType): string {
  if (type === 'INCOME' || type === 'REFUND') return '+';
  if (type === 'EXPENSE' || type === 'DEBT_PAYMENT') return '-';
  return '';
}

interface TransactionTableProps {
  transactions: Transaction[];
  accountsById: Map<string, Account>;
  categoriesById: Map<string, Category>;
  /** Hidden when the table is already scoped to one account (e.g. on the account detail page). */
  showAccountColumn?: boolean;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export function TransactionTable({
  transactions,
  accountsById,
  categoriesById,
  showAccountColumn = true,
  onEdit,
  onDelete,
}: TransactionTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          {showAccountColumn && <TableHead>Account</TableHead>}
          <TableHead>Category</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((transaction) => {
          const badge = TYPE_BADGE[transaction.type];
          const category = transaction.categoryId
            ? categoriesById.get(transaction.categoryId)
            : undefined;
          const account = accountsById.get(transaction.accountId);
          const label = transaction.description || transaction.merchant || badge.label;

          return (
            <TableRow key={transaction.id}>
              <TableCell className="text-muted-foreground">
                {new Date(transaction.transactionDate).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </TableCell>
              <TableCell>
                <div className="font-medium">{label}</div>
                {transaction.merchant && transaction.description && (
                  <div className="text-xs text-muted-foreground">{transaction.merchant}</div>
                )}
              </TableCell>
              {showAccountColumn && (
                <TableCell className="text-muted-foreground">{account?.name ?? '—'}</TableCell>
              )}
              <TableCell className="text-muted-foreground">{category?.name ?? '—'}</TableCell>
              <TableCell>
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </TableCell>
              <TableCell
                className={`text-right font-medium tabular-nums ${amountColor(transaction.type)}`}
              >
                {amountPrefix(transaction.type)}
                {formatMoney(transaction.amount)}
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontalIcon className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit(transaction)}>Edit</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => onDelete(transaction)}>
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
