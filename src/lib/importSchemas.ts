import { z } from 'zod';
import { inputValueToMinorUnits } from './money';
import type { CreateAccountInput } from '@/hooks/useAccounts';
import type { CreateCategoryInput } from '@/hooks/useCategories';
import type { CreateTransactionInput } from '@/hooks/useTransactions';
import type { CreateCreditCardInput } from '@/hooks/useCreditCards';
import type { CreateLoanInput } from '@/hooks/useLoans';
import type { Account, Category, Loan } from '@/types/api';

/**
 * JSON import row shapes and their mapping to each entity's create payload.
 * Rows reference other entities (accounts/categories/loans) BY NAME, not
 * id, so a template is actually fillable by hand — names are resolved
 * against whatever the user currently has via the lookup context passed to
 * each parser. All the same validation/business rules as the manual forms
 * still apply, since the resulting payload goes through the same create
 * mutation (and therefore the same server-side validation) either way.
 */

function money(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new Error(`"${field}" must be a decimal amount string, e.g. "1250.50"`);
  }
  const minorUnits = inputValueToMinorUnits(value);
  if (minorUnits === null) {
    throw new Error(`"${field}" is not a valid amount: "${value}"`);
  }
  return minorUnits;
}

function findByName<T extends { id: string; name: string }>(
  items: T[],
  name: string,
  kind: string,
): T {
  const match = items.find((item) => item.name.trim().toLowerCase() === name.trim().toLowerCase());
  if (!match) {
    throw new Error(`No ${kind} named "${name}" — check spelling, or create it first.`);
  }
  return match;
}

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Invalid row';
}

// ---------------------------------------------------------------------------
// Accounts

export const ACCOUNT_IMPORT_TEMPLATE = [
  {
    name: 'HDFC Salary Account',
    type: 'BANK',
    institution: 'HDFC Bank',
    openingBalance: '150000.00',
  },
  { name: 'Cash', type: 'CASH', openingBalance: '2000.00' },
];

const accountRowSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  type: z.enum(['BANK', 'CASH', 'INVESTMENT']),
  institution: z.string().trim().optional(),
  openingBalance: z.string().optional(),
});

export function parseAccountRow(row: unknown): CreateAccountInput {
  const result = accountRowSchema.safeParse(row);
  if (!result.success) throw new Error(firstZodMessage(result.error));
  const data = result.data;
  return {
    name: data.name,
    type: data.type,
    institution: data.institution,
    openingBalance: money(data.openingBalance ?? '0.00', 'openingBalance'),
  };
}

// ---------------------------------------------------------------------------
// Categories

export const CATEGORY_IMPORT_TEMPLATE = [
  { name: 'Subscriptions', type: 'EXPENSE', parentName: 'Bills' },
  { name: 'Freelance', type: 'INCOME' },
];

const categoryRowSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  type: z.enum(['INCOME', 'EXPENSE']),
  parentName: z.string().trim().optional(),
});

export function parseCategoryRow(row: unknown, categories: Category[]): CreateCategoryInput {
  const result = categoryRowSchema.safeParse(row);
  if (!result.success) throw new Error(firstZodMessage(result.error));
  const data = result.data;

  let parentId: string | undefined;
  if (data.parentName) {
    const parent = findByName(categories, data.parentName, 'category');
    if (parent.type !== data.type) {
      throw new Error(
        `Parent category "${data.parentName}" is ${parent.type}, but this row is ${data.type}`,
      );
    }
    parentId = parent.id;
  }

  return { name: data.name, type: data.type, parentId };
}

// ---------------------------------------------------------------------------
// Transactions

export const TRANSACTION_IMPORT_TEMPLATE = [
  {
    type: 'EXPENSE',
    account: 'HDFC Salary Account',
    amount: '450.00',
    date: '2026-08-15',
    merchant: 'BigBasket',
    category: 'Groceries',
    description: 'Weekly groceries',
  },
  {
    type: 'INCOME',
    account: 'HDFC Salary Account',
    amount: '120000.00',
    date: '2026-08-01',
    category: 'Salary',
    description: 'Monthly salary',
  },
  {
    type: 'REFUND',
    account: 'HDFC Salary Account',
    amount: '500.00',
    date: '2026-08-10',
    category: 'Shopping',
    description: 'Refund for returned item',
  },
  {
    type: 'TRANSFER',
    account: 'HDFC Salary Account',
    toAccount: 'HDFC Credit Card',
    amount: '6000.00',
    date: '2026-08-20',
    description: 'Credit card payment',
  },
  {
    type: 'DEBT_PAYMENT',
    account: 'HDFC Salary Account',
    loan: 'Personal Loan',
    amount: '16490.00',
    principal: '11800.00',
    interest: '4690.00',
    date: '2026-08-05',
    description: 'Personal loan EMI',
  },
];

const transactionRowSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE', 'REFUND', 'TRANSFER', 'DEBT_PAYMENT']),
  account: z.string().trim().min(1, 'account is required'),
  toAccount: z.string().trim().optional(),
  loan: z.string().trim().optional(),
  amount: z.string().min(1, 'amount is required'),
  principal: z.string().optional(),
  interest: z.string().optional(),
  date: z.string().min(1, 'date is required'),
  merchant: z.string().trim().optional(),
  category: z.string().trim().optional(),
  description: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export interface TransactionImportContext {
  accounts: Account[];
  categories: Category[];
  loans: Loan[];
}

export function parseTransactionRow(
  row: unknown,
  { accounts, categories, loans }: TransactionImportContext,
): CreateTransactionInput {
  const result = transactionRowSchema.safeParse(row);
  if (!result.success) throw new Error(firstZodMessage(result.error));
  const data = result.data;

  const account = findByName(accounts, data.account, 'account');
  const transactionDate = new Date(data.date);
  if (Number.isNaN(transactionDate.getTime())) {
    throw new Error(`"date" is not a valid date: "${data.date}"`);
  }
  const isoDate = transactionDate.toISOString();
  const amount = money(data.amount, 'amount');

  if (data.type === 'TRANSFER') {
    if (!data.toAccount) throw new Error('"toAccount" is required for a TRANSFER row');
    const toAccount = findByName(accounts, data.toAccount, 'account');
    return {
      type: 'TRANSFER',
      accountId: account.id,
      toAccountId: toAccount.id,
      amount,
      transactionDate: isoDate,
      description: data.description,
      notes: data.notes,
    };
  }

  if (data.type === 'DEBT_PAYMENT') {
    if (!data.loan) throw new Error('"loan" is required for a DEBT_PAYMENT row');
    if (!data.principal || !data.interest) {
      throw new Error('"principal" and "interest" are required for a DEBT_PAYMENT row');
    }
    const loan = findByName(
      loans.map((l) => ({ id: l.id, name: l.account.name })),
      data.loan,
      'loan',
    );
    const principal = money(data.principal, 'principal');
    const interest = money(data.interest, 'interest');
    if (BigInt(principal) + BigInt(interest) !== BigInt(amount)) {
      throw new Error('"principal" + "interest" must equal "amount"');
    }
    return {
      type: 'DEBT_PAYMENT',
      accountId: account.id,
      loanId: loan.id,
      amount,
      principal,
      interest,
      transactionDate: isoDate,
      description: data.description,
      notes: data.notes,
    };
  }

  // INCOME / EXPENSE / REFUND
  const categoryId = data.category
    ? findByName(categories, data.category, 'category').id
    : undefined;

  return {
    type: data.type,
    accountId: account.id,
    amount,
    transactionDate: isoDate,
    merchant: data.merchant,
    categoryId,
    description: data.description,
    notes: data.notes,
  };
}

// ---------------------------------------------------------------------------
// Credit cards

export const CREDIT_CARD_IMPORT_TEMPLATE = [
  {
    name: 'HDFC Credit Card',
    institution: 'HDFC Bank',
    creditLimit: '150000.00',
    statementDate: 3,
    paymentDueDate: 20,
    minimumPaymentPercentage: 5,
    openingOutstanding: '0.00',
  },
];

const creditCardRowSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  institution: z.string().trim().optional(),
  creditLimit: z.string().min(1, 'creditLimit is required'),
  statementDate: z.number().int().min(1).max(31),
  paymentDueDate: z.number().int().min(1).max(31),
  minimumPaymentPercentage: z.number().int().min(0).max(100).optional(),
  openingOutstanding: z.string().optional(),
});

export function parseCreditCardRow(row: unknown): CreateCreditCardInput {
  const result = creditCardRowSchema.safeParse(row);
  if (!result.success) throw new Error(firstZodMessage(result.error));
  const data = result.data;
  return {
    name: data.name,
    institution: data.institution,
    creditLimit: money(data.creditLimit, 'creditLimit'),
    statementDate: data.statementDate,
    paymentDueDate: data.paymentDueDate,
    minimumPaymentPercentage: data.minimumPaymentPercentage,
    openingOutstanding: data.openingOutstanding
      ? money(data.openingOutstanding, 'openingOutstanding')
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Loans

export const LOAN_IMPORT_TEMPLATE = [
  {
    name: 'Personal Loan',
    institution: 'HDFC Bank',
    lender: 'HDFC Bank',
    originalPrincipal: '500000.00',
    interestRate: 11.5,
    tenureMonths: 36,
    emiAmount: '16490.00',
    emiDay: 5,
    startDate: '2026-02-05',
  },
];

const loanRowSchema = z.object({
  name: z.string().trim().min(1, 'name is required'),
  institution: z.string().trim().optional(),
  lender: z.string().trim().min(1, 'lender is required'),
  originalPrincipal: z.string().min(1, 'originalPrincipal is required'),
  interestRate: z.number().min(0).max(100),
  tenureMonths: z.number().int().positive(),
  emiAmount: z.string().min(1, 'emiAmount is required'),
  emiDay: z.number().int().min(1).max(31),
  startDate: z.string().min(1, 'startDate is required'),
});

export function parseLoanRow(row: unknown): CreateLoanInput {
  const result = loanRowSchema.safeParse(row);
  if (!result.success) throw new Error(firstZodMessage(result.error));
  const data = result.data;
  const startDate = new Date(data.startDate);
  if (Number.isNaN(startDate.getTime())) {
    throw new Error(`"startDate" is not a valid date: "${data.startDate}"`);
  }
  return {
    name: data.name,
    institution: data.institution,
    lender: data.lender,
    originalPrincipal: money(data.originalPrincipal, 'originalPrincipal'),
    interestRate: data.interestRate,
    tenureMonths: data.tenureMonths,
    emiAmount: money(data.emiAmount, 'emiAmount'),
    emiDay: data.emiDay,
    startDate: startDate.toISOString(),
  };
}
