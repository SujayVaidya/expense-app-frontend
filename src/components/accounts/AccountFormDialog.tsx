import { useEffect } from 'react';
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
import { useCreateAccount, useUpdateAccount } from '@/hooks/useAccounts';
import { inputValueToMinorUnits, minorUnitsToInputValue } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Account, AccountType } from '@/types/api';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'BANK', label: 'Bank' },
  { value: 'CASH', label: 'Cash' },
  { value: 'INVESTMENT', label: 'Investment' },
];

const formSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  type: z.enum(['BANK', 'CASH', 'INVESTMENT']),
  institution: z.string().trim().max(120).optional(),
  openingBalance: z
    .string()
    .trim()
    .refine((value) => inputValueToMinorUnits(value) !== null, 'Enter a valid amount'),
});

type FormValues = z.infer<typeof formSchema>;

interface AccountFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: Account;
}

/** Create or edit a BANK/CASH/INVESTMENT account. Credit cards and loans have their own dedicated forms (they carry extra metadata). */
export function AccountFormDialog({ open, onOpenChange, account }: AccountFormDialogProps) {
  const isEditing = !!account;
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount(account?.id ?? '');

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', type: 'BANK', institution: '', openingBalance: '0.00' },
  });

  useEffect(() => {
    if (open) {
      form.reset(
        account
          ? {
              name: account.name,
              type: account.type as 'BANK' | 'CASH' | 'INVESTMENT',
              institution: account.institution ?? '',
              openingBalance: minorUnitsToInputValue(account.openingBalance),
            }
          : { name: '', type: 'BANK', institution: '', openingBalance: '0.00' },
      );
    }
  }, [open, account, form]);

  async function onSubmit(values: FormValues) {
    try {
      if (isEditing) {
        await updateAccount.mutateAsync({
          name: values.name,
          institution: values.institution || null,
        });
        toast.success('Account updated');
      } else {
        const openingBalance = inputValueToMinorUnits(values.openingBalance)!;
        await createAccount.mutateAsync({
          name: values.name,
          type: values.type,
          institution: values.institution || undefined,
          openingBalance,
        });
        toast.success('Account created');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(friendlyErrorMessage(error));
    }
  }

  const isSubmitting = createAccount.isPending || updateAccount.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit account' : 'New account'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. HDFC Salary Account" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                      {ACCOUNT_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="institution"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Institution (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. HDFC Bank" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!isEditing && (
              <FormField
                control={form.control}
                name="openingBalance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Opening balance (₹)</FormLabel>
                    <FormControl>
                      <Input inputMode="decimal" placeholder="0.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create account'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
