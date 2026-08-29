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
import { useCreateCreditCard, useUpdateCreditCard } from '@/hooks/useCreditCards';
import { inputValueToMinorUnits } from '@/lib/money';
import { friendlyErrorMessage } from '@/lib/api-error';
import type { CreditCard } from '@/types/api';

const dayField = z.coerce.number().int().min(1).max(31);

const formSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  institution: z.string().trim().max(120).optional(),
  creditLimit: z
    .string()
    .trim()
    .refine((v) => inputValueToMinorUnits(v) !== null, 'Enter a valid amount'),
  statementDate: dayField,
  paymentDueDate: dayField,
  minimumPaymentPercentage: z.coerce.number().int().min(0).max(100).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function CreditCardFormDialog({
  open,
  onOpenChange,
  creditCard,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditCard?: CreditCard;
}) {
  const isEditing = !!creditCard;
  const createCreditCard = useCreateCreditCard();
  const updateCreditCard = useUpdateCreditCard(creditCard?.id ?? '');

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      institution: '',
      creditLimit: '',
      statementDate: 1,
      paymentDueDate: 20,
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      creditCard
        ? {
            name: creditCard.account.name,
            institution: creditCard.account.institution ?? '',
            creditLimit: (Number(creditCard.creditLimit) / 100).toFixed(2),
            statementDate: creditCard.statementDate,
            paymentDueDate: creditCard.paymentDueDate,
            minimumPaymentPercentage: creditCard.minimumPaymentPercentage ?? undefined,
          }
        : { name: '', institution: '', creditLimit: '', statementDate: 1, paymentDueDate: 20 },
    );
  }, [open, creditCard, form]);

  async function onSubmit(values: FormValues) {
    try {
      if (isEditing) {
        await updateCreditCard.mutateAsync({
          name: values.name,
          institution: values.institution || null,
          creditLimit: inputValueToMinorUnits(values.creditLimit)!,
          statementDate: values.statementDate,
          paymentDueDate: values.paymentDueDate,
          minimumPaymentPercentage: values.minimumPaymentPercentage ?? null,
        });
        toast.success('Credit card updated');
      } else {
        await createCreditCard.mutateAsync({
          name: values.name,
          institution: values.institution || undefined,
          creditLimit: inputValueToMinorUnits(values.creditLimit)!,
          statementDate: values.statementDate,
          paymentDueDate: values.paymentDueDate,
          minimumPaymentPercentage: values.minimumPaymentPercentage,
        });
        toast.success('Credit card added');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(friendlyErrorMessage(error));
    }
  }

  const isSubmitting = createCreditCard.isPending || updateCreditCard.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit credit card' : 'Add credit card'}</DialogTitle>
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
                    <Input placeholder="e.g. HDFC Credit Card" {...field} />
                  </FormControl>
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
            <FormField
              control={form.control}
              name="creditLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Credit limit (₹)</FormLabel>
                  <FormControl>
                    <Input inputMode="decimal" placeholder="100000.00" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="statementDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statement day</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={31} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paymentDueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due day</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={31} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="minimumPaymentPercentage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum payment % (optional)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={100} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add credit card'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
