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
import { useCreateLoan, useUpdateLoan } from '@/hooks/useLoans';
import { inputValueToMinorUnits } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { Loan } from '@/types/api';

const moneyField = z
  .string()
  .trim()
  .refine((v) => inputValueToMinorUnits(v) !== null, 'Enter a valid amount');
const dayField = z.coerce.number().int().min(1).max(31);

const createSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  institution: z.string().trim().max(120).optional(),
  lender: z.string().trim().min(1, 'Lender is required').max(120),
  originalPrincipal: moneyField,
  interestRate: z.coerce.number().min(0).max(100),
  tenureMonths: z.coerce.number().int().positive(),
  emiAmount: moneyField,
  emiDay: dayField,
  startDate: z.string().min(1, 'Start date is required'),
});

type CreateValues = z.infer<typeof createSchema>;

export function LoanFormDialog({
  open,
  onOpenChange,
  loan,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan?: Loan;
}) {
  const isEditing = !!loan;
  const createLoan = useCreateLoan();
  const updateLoan = useUpdateLoan(loan?.id ?? '');

  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      name: '',
      institution: '',
      lender: '',
      originalPrincipal: '',
      interestRate: 0,
      tenureMonths: 12,
      emiAmount: '',
      emiDay: 5,
      startDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    if (!open) return;
    if (loan) {
      form.reset({
        name: loan.account.name,
        institution: loan.account.institution ?? '',
        lender: loan.lender,
        originalPrincipal: (Number(loan.originalPrincipal) / 100).toFixed(2),
        interestRate: Number(loan.interestRate),
        tenureMonths: loan.tenureMonths,
        emiAmount: (Number(loan.emiAmount) / 100).toFixed(2),
        emiDay: loan.emiDay,
        startDate: loan.startDate.slice(0, 10),
      });
    } else {
      form.reset({
        name: '',
        institution: '',
        lender: '',
        originalPrincipal: '',
        interestRate: 0,
        tenureMonths: 12,
        emiAmount: '',
        emiDay: 5,
        startDate: new Date().toISOString().slice(0, 10),
      });
    }
  }, [open, loan, form]);

  async function onSubmit(values: CreateValues) {
    try {
      if (isEditing) {
        await updateLoan.mutateAsync({
          name: values.name,
          institution: values.institution || null,
          lender: values.lender,
          interestRate: values.interestRate,
          emiAmount: inputValueToMinorUnits(values.emiAmount)!,
          emiDay: values.emiDay,
        });
        toast.success('Loan updated');
      } else {
        await createLoan.mutateAsync({
          name: values.name,
          institution: values.institution || undefined,
          lender: values.lender,
          originalPrincipal: inputValueToMinorUnits(values.originalPrincipal)!,
          interestRate: values.interestRate,
          tenureMonths: values.tenureMonths,
          emiAmount: inputValueToMinorUnits(values.emiAmount)!,
          emiDay: values.emiDay,
          startDate: new Date(values.startDate).toISOString(),
        });
        toast.success('Loan added');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(friendlyErrorMessage(error));
    }
  }

  const isSubmitting = createLoan.isPending || updateLoan.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit loan' : 'Add loan'}</DialogTitle>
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
                    <Input placeholder="e.g. Personal Loan" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lender</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. HDFC Bank" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!isEditing && (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="originalPrincipal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Principal (₹)</FormLabel>
                      <FormControl>
                        <Input inputMode="decimal" placeholder="500000.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tenureMonths"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tenure (months)</FormLabel>
                      <FormControl>
                        <Input type="number" min={1} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="interestRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Interest rate (% p.a.)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min={0} max={100} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emiAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EMI (₹)</FormLabel>
                    <FormControl>
                      <Input inputMode="decimal" placeholder="16490.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="emiDay"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EMI day of month</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={31} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {!isEditing && (
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add loan'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
