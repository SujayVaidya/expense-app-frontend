import { describe, expect, it } from 'vitest';
import { transactionFormSchema } from './TransactionFormDialog';

const BASE = {
  amount: '500.00',
  transactionDate: '2026-08-15',
  accountId: '11111111-1111-1111-1111-111111111111',
};

describe('transactionFormSchema', () => {
  it('accepts a valid EXPENSE', () => {
    const result = transactionFormSchema.safeParse({ ...BASE, type: 'EXPENSE' });
    expect(result.success).toBe(true);
  });

  it('rejects a TRANSFER with no destination account', () => {
    const result = transactionFormSchema.safeParse({ ...BASE, type: 'TRANSFER' });
    expect(result.success).toBe(false);
  });

  it('rejects a TRANSFER to the same account', () => {
    const result = transactionFormSchema.safeParse({
      ...BASE,
      type: 'TRANSFER',
      toAccountId: BASE.accountId,
    });
    expect(result.success).toBe(false);
  });

  it('accepts a TRANSFER to a different account', () => {
    const result = transactionFormSchema.safeParse({
      ...BASE,
      type: 'TRANSFER',
      toAccountId: '22222222-2222-2222-2222-222222222222',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a DEBT_PAYMENT with no loan selected', () => {
    const result = transactionFormSchema.safeParse({
      ...BASE,
      type: 'DEBT_PAYMENT',
      principal: '400.00',
      interest: '100.00',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a DEBT_PAYMENT where principal + interest does not equal amount', () => {
    const result = transactionFormSchema.safeParse({
      ...BASE,
      type: 'DEBT_PAYMENT',
      loanId: '33333333-3333-3333-3333-333333333333',
      principal: '300.00',
      interest: '100.00', // 300 + 100 = 400, but amount is 500
    });
    expect(result.success).toBe(false);
  });

  it('accepts a DEBT_PAYMENT where principal + interest equals amount exactly', () => {
    const result = transactionFormSchema.safeParse({
      ...BASE,
      type: 'DEBT_PAYMENT',
      loanId: '33333333-3333-3333-3333-333333333333',
      principal: '400.00',
      interest: '100.00',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a malformed amount', () => {
    const result = transactionFormSchema.safeParse({ ...BASE, type: 'EXPENSE', amount: 'abc' });
    expect(result.success).toBe(false);
  });
});
