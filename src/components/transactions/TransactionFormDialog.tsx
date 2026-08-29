import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { useLoans } from '@/hooks/useLoans';
import { useCreateTransaction, useUpdateTransaction } from '@/hooks/useTransactions';
import { inputValueToMinorUnits, minorUnitsToInputValue } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Transaction, TransactionType } from '@/types/api';

const TYPE_LABEL: Record<TransactionType, string> = {
  INCOME: 'Income',
  EXPENSE: 'Expense',
  REFUND: 'Refund',
  TRANSFER: 'Transfer',
  DEBT_PAYMENT: 'Debt payment (loan EMI)',
};

const moneyField = z
  .string()
  .trim()
  .refine((v) => inputValueToMinorUnits(v) !== null, 'Enter a valid amount');

export const transactionFormSchema = z
  .object({
    type: z.enum(['INCOME', 'EXPENSE', 'REFUND', 'TRANSFER', 'DEBT_PAYMENT']),
    accountId: z.string().uuid('Choose an account'),
    toAccountId: z.string().optional(),
    loanId: z.string().optional(),
    amount: moneyField,
    principal: z.string().optional(),
    interest: z.string().optional(),
    transactionDate: z.string().min(1, 'Date is required'),
    merchant: z.string().trim().max(120).optional(),
    categoryId: z.string().optional(),
    description: z.string().trim().max(255).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'TRANSFER') {
      if (!data.toAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Choose a destination account',
          path: ['toAccountId'],
        });
      } else if (data.toAccountId === data.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Cannot transfer to the same account',
          path: ['toAccountId'],
        });
      }
    }
    if (data.type === 'DEBT_PAYMENT') {
      if (!data.loanId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Choose a loan', path: ['loanId'] });
      }
      const principal = inputValueToMinorUnits(data.principal ?? '');
      const interest = inputValueToMinorUnits(data.interest ?? '');
      const amount = inputValueToMinorUnits(data.amount);
      if (principal === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Enter the principal portion',
          path: ['principal'],
        });
      }
      if (interest === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Enter the interest portion',
          path: ['interest'],
        });
      }
      if (principal !== null && interest !== null && amount !== null) {
        if (BigInt(principal) + BigInt(interest) !== BigInt(amount)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Principal + interest must equal the total amount',
            path: ['interest'],
          });
        }
      }
    }
  });

type FormValues = z.infer<typeof transactionFormSchema>;

function toDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction?: Transaction;
  /** Preselect an account (e.g. opened from that account's detail page). */
  defaultAccountId?: string;
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  transaction,
  defaultAccountId,
}: TransactionFormDialogProps) {
  const isEditing = !!transaction;
  const { data: accounts } = useAccounts({ isActive: true });
  const { data: categories } = useCategories();
  const { data: loans } = useLoans();
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction(transaction?.id ?? '');

  const form = useForm<FormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: 'EXPENSE',
      accountId: defaultAccountId ?? '',
      amount: '',
      transactionDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      form.reset({
        type: transaction.type,
        accountId: transaction.accountId,
        amount: minorUnitsToInputValue(transaction.amount),
        transactionDate: toDateInputValue(transaction.transactionDate),
        merchant: transaction.merchant ?? '',
        categoryId: transaction.categoryId ?? undefined,
        description: transaction.description ?? '',
        notes: transaction.notes ?? '',
      });
    } else {
      form.reset({
        type: 'EXPENSE',
        accountId: defaultAccountId ?? '',
        amount: '',
        transactionDate: new Date().toISOString().slice(0, 10),
      });
    }
  }, [open, transaction, defaultAccountId, form]);

  const type = form.watch('type');
  const nonLoanAccounts = useMemo(
    () => accounts?.filter((a) => a.type !== 'LOAN') ?? [],
    [accounts],
  );
  const relevantCategories = useMemo(
    () => categories?.filter((c) => c.type === (type === 'INCOME' ? 'INCOME' : 'EXPENSE')) ?? [],
    [categories, type],
  );

  async function onSubmit(values: FormValues) {
    const amount = inputValueToMinorUnits(values.amount)!;
    const transactionDate = new Date(values.transactionDate).toISOString();

    try {
      if (isEditing) {
        await updateTransaction.mutateAsync({
          amount,
          transactionDate,
          description: values.description || null,
          merchant: values.type !== 'TRANSFER' ? values.merchant || null : undefined,
          categoryId:
            values.type === 'INCOME' || values.type === 'EXPENSE' || values.type === 'REFUND'
              ? values.categoryId || null
              : undefined,
          notes: values.notes || null,
          principal:
            values.type === 'DEBT_PAYMENT' ? inputValueToMinorUnits(values.principal!)! : undefined,
          interest:
            values.type === 'DEBT_PAYMENT' ? inputValueToMinorUnits(values.interest!)! : undefined,
        });
        toast.success('Transaction updated');
      } else if (values.type === 'TRANSFER') {
        await createTransaction.mutateAsync({
          type: 'TRANSFER',
          accountId: values.accountId,
          toAccountId: values.toAccountId!,
          amount,
          transactionDate,
          description: values.description || undefined,
          notes: values.notes || undefined,
        });
        toast.success('Transfer recorded');
      } else if (values.type === 'DEBT_PAYMENT') {
        await createTransaction.mutateAsync({
          type: 'DEBT_PAYMENT',
          accountId: values.accountId,
          loanId: values.loanId!,
          amount,
          principal: inputValueToMinorUnits(values.principal!)!,
          interest: inputValueToMinorUnits(values.interest!)!,
          transactionDate,
          description: values.description || undefined,
          notes: values.notes || undefined,
        });
        toast.success('Debt payment recorded');
      } else {
        await createTransaction.mutateAsync({
          type: values.type,
          accountId: values.accountId,
          amount,
          transactionDate,
          merchant: values.merchant || undefined,
          categoryId: values.categoryId || undefined,
          description: values.description || undefined,
          notes: values.notes || undefined,
        });
        toast.success('Transaction added');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(friendlyErrorMessage(error));
    }
  }

  const isSubmitting = createTransaction.isPending || updateTransaction.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit transaction' : 'Add transaction'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={isEditing}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(Object.keys(TYPE_LABEL) as TransactionType[]).map((value) => (
                        <SelectItem key={value} value={value}>
                          {TYPE_LABEL[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (₹)</FormLabel>
                    <FormControl>
                      <Input inputMode="decimal" placeholder="0.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="transactionDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="accountId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {type === 'TRANSFER'
                      ? 'From account'
                      : type === 'DEBT_PAYMENT'
                        ? 'Pay from'
                        : 'Account'}
                  </FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={isEditing}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose an account" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {nonLoanAccounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {type === 'TRANSFER' && !isEditing && (
              <FormField
                control={form.control}
                name="toAccountId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>To account</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose destination account" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {nonLoanAccounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {type === 'DEBT_PAYMENT' && (
              <>
                {!isEditing && (
                  <FormField
                    control={form.control}
                    name="loanId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Loan</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a loan" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {(loans ?? []).map((loan) => (
                              <SelectItem key={loan.id} value={loan.id}>
                                {loan.account.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="principal"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Principal (₹)</FormLabel>
                        <FormControl>
                          <Input inputMode="decimal" placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="interest"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Interest (₹)</FormLabel>
                        <FormControl>
                          <Input inputMode="decimal" placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Principal + interest must add up to the total amount. Check the loan's
                  amortization schedule for the expected split.
                </p>
              </>
            )}

            {(type === 'INCOME' || type === 'EXPENSE' || type === 'REFUND') && (
              <>
                <FormField
                  control={form.control}
                  name="merchant"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Merchant (optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. BigBasket" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category (optional)</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {relevantCategories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.parentId ? `— ${category.name}` : category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add transaction'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
