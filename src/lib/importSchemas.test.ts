import { describe, expect, it } from 'vitest';
import {
  parseAccountRow,
  parseCategoryRow,
  parseCreditCardRow,
  parseLoanRow,
  parseTransactionRow,
} from './importSchemas';
import type { Account, Category, Loan } from '@/types/api';

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    userId: 'user-1',
    name: 'HDFC Salary Account',
    type: 'BANK',
    institution: null,
    currency: 'INR',
    openingBalance: '0',
    currentBalance: '0',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('parseAccountRow', () => {
  it('converts a human-friendly amount to minor units', () => {
    const result = parseAccountRow({ name: 'Cash', type: 'CASH', openingBalance: '2000.00' });
    expect(result.openingBalance).toBe('200000');
  });

  it('defaults openingBalance to 0 when omitted', () => {
    const result = parseAccountRow({ name: 'Cash', type: 'CASH' });
    expect(result.openingBalance).toBe('0');
  });

  it('rejects an unknown account type', () => {
    expect(() => parseAccountRow({ name: 'X', type: 'LOAN' })).toThrow();
  });

  it('rejects a malformed amount', () => {
    expect(() => parseAccountRow({ name: 'X', type: 'CASH', openingBalance: 'abc' })).toThrow();
  });
});

describe('parseCategoryRow', () => {
  const parent: Category = {
    id: 'cat-1',
    userId: null,
    name: 'Bills',
    parentId: null,
    type: 'EXPENSE',
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };

  it('resolves a parent by name', () => {
    const result = parseCategoryRow(
      { name: 'Subscriptions', type: 'EXPENSE', parentName: 'Bills' },
      [parent],
    );
    expect(result.parentId).toBe('cat-1');
  });

  it('throws when the named parent does not exist', () => {
    expect(() =>
      parseCategoryRow({ name: 'Subscriptions', type: 'EXPENSE', parentName: 'Nope' }, [parent]),
    ).toThrow(/No category named/);
  });

  it('throws when parent/child types mismatch', () => {
    expect(() =>
      parseCategoryRow({ name: 'Freelance', type: 'INCOME', parentName: 'Bills' }, [parent]),
    ).toThrow(/is EXPENSE/);
  });
});

describe('parseTransactionRow', () => {
  const accounts = [
    account({ id: 'acc-1', name: 'HDFC Salary Account' }),
    account({ id: 'acc-2', name: 'HDFC Credit Card' }),
  ];
  const categories: Category[] = [
    {
      id: 'cat-1',
      userId: null,
      name: 'Groceries',
      parentId: null,
      type: 'EXPENSE',
      isActive: true,
      createdAt: '',
      updatedAt: '',
    },
  ];
  const loans: Loan[] = [
    {
      id: 'loan-1',
      accountId: 'acc-3',
      lender: 'HDFC Bank',
      originalPrincipal: '50000000',
      interestRate: '11.5',
      tenureMonths: 36,
      emiAmount: '1649000',
      emiDay: 5,
      startDate: '2026-02-05T00:00:00.000Z',
      createdAt: '',
      updatedAt: '',
      account: account({ id: 'acc-3', name: 'Personal Loan', type: 'LOAN' }),
      payments: [],
      snapshot: {
        currentPrincipal: '50000000',
        remainingTenureMonths: 36,
        estimatedRemainingInterest: '0',
        estimatedPayoffDate: '2029-02-05T00:00:00.000Z',
        remainingSchedule: [],
      },
      nextPaymentDate: '2026-02-05T00:00:00.000Z',
    },
  ];

  it('resolves an EXPENSE row by account/category name', () => {
    const result = parseTransactionRow(
      {
        type: 'EXPENSE',
        account: 'HDFC Salary Account',
        amount: '450.00',
        date: '2026-08-15',
        category: 'Groceries',
      },
      { accounts, categories, loans },
    );
    expect(result).toMatchObject({
      type: 'EXPENSE',
      accountId: 'acc-1',
      amount: '45000',
      categoryId: 'cat-1',
    });
  });

  it('resolves a TRANSFER row by from/to account name', () => {
    const result = parseTransactionRow(
      {
        type: 'TRANSFER',
        account: 'HDFC Salary Account',
        toAccount: 'HDFC Credit Card',
        amount: '6000.00',
        date: '2026-08-20',
      },
      { accounts, categories, loans },
    );
    expect(result).toMatchObject({
      type: 'TRANSFER',
      accountId: 'acc-1',
      toAccountId: 'acc-2',
      amount: '600000',
    });
  });

  it('rejects a DEBT_PAYMENT where principal + interest does not equal amount', () => {
    expect(() =>
      parseTransactionRow(
        {
          type: 'DEBT_PAYMENT',
          account: 'HDFC Salary Account',
          loan: 'Personal Loan',
          amount: '16490.00',
          principal: '10000.00',
          interest: '1000.00',
          date: '2026-08-05',
        },
        { accounts, categories, loans },
      ),
    ).toThrow(/principal.*interest.*equal/);
  });

  it('accepts a DEBT_PAYMENT that reconciles exactly', () => {
    const result = parseTransactionRow(
      {
        type: 'DEBT_PAYMENT',
        account: 'HDFC Salary Account',
        loan: 'Personal Loan',
        amount: '16490.00',
        principal: '11800.00',
        interest: '4690.00',
        date: '2026-08-05',
      },
      { accounts, categories, loans },
    );
    expect(result).toMatchObject({ type: 'DEBT_PAYMENT', loanId: 'loan-1' });
  });

  it('throws a readable error for an unknown account name', () => {
    expect(() =>
      parseTransactionRow(
        { type: 'EXPENSE', account: 'Nonexistent Bank', amount: '10.00', date: '2026-08-01' },
        { accounts, categories, loans },
      ),
    ).toThrow(/No account named "Nonexistent Bank"/);
  });
});

describe('parseCreditCardRow', () => {
  it('converts amounts and passes through day-of-month fields', () => {
    const result = parseCreditCardRow({
      name: 'HDFC Credit Card',
      creditLimit: '150000.00',
      statementDate: 3,
      paymentDueDate: 20,
    });
    expect(result.creditLimit).toBe('15000000');
    expect(result.statementDate).toBe(3);
  });
});

describe('parseLoanRow', () => {
  it('converts amounts and dates', () => {
    const result = parseLoanRow({
      name: 'Personal Loan',
      lender: 'HDFC Bank',
      originalPrincipal: '500000.00',
      interestRate: 11.5,
      tenureMonths: 36,
      emiAmount: '16490.00',
      emiDay: 5,
      startDate: '2026-02-05',
    });
    expect(result.originalPrincipal).toBe('50000000');
    expect(result.emiAmount).toBe('1649000');
    expect(result.startDate).toBe(new Date('2026-02-05').toISOString());
  });
});
