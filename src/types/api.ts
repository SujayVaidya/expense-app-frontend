/**
 * TypeScript shapes mirroring the API's JSON responses
 * (expense-app-backend/docs/api.md). Money fields are decimal-minor-unit
 * strings — see src/lib/money.ts. Kept in sync by hand since web/mobile/API
 * are separate repositories; this is the single place that mapping lives
 * for the web app.
 */

export type AccountType = 'BANK' | 'CREDIT_CARD' | 'CASH' | 'LOAN' | 'INVESTMENT';
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'DEBT_PAYMENT' | 'REFUND';
export type CategoryType = 'INCOME' | 'EXPENSE';

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  institution: string | null;
  currency: string;
  openingBalance: string;
  currentBalance: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string | null;
  name: string;
  parentId: string | null;
  type: CategoryType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  type: TransactionType;
  amount: string;
  transactionDate: string;
  description: string | null;
  merchant: string | null;
  categoryId: string | null;
  notes: string | null;
  transferId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface CreditCardSnapshot {
  outstanding: string;
  creditLimit: string;
  availableCredit: string;
  utilizationPercent: number;
  isOverLimit: boolean;
}

export interface CreditCard {
  id: string;
  accountId: string;
  creditLimit: string;
  statementDate: number;
  paymentDueDate: number;
  minimumPaymentPercentage: number | null;
  createdAt: string;
  updatedAt: string;
  account: Account;
  snapshot: CreditCardSnapshot;
}

export interface AmortizationRow {
  month: number;
  openingPrincipal: string;
  emi: string;
  interest: string;
  principal: string;
  closingPrincipal: string;
}

export interface LoanSnapshot {
  currentPrincipal: string;
  remainingTenureMonths: number;
  estimatedRemainingInterest: string;
  estimatedPayoffDate: string;
  remainingSchedule: AmortizationRow[];
}

export interface Loan {
  id: string;
  accountId: string;
  lender: string;
  originalPrincipal: string;
  interestRate: string;
  tenureMonths: number;
  emiAmount: string;
  emiDay: number;
  startDate: string;
  createdAt: string;
  updatedAt: string;
  account: Account;
  payments: Array<{
    id: string;
    paymentDate: string;
    principal: string;
    interest: string;
    transactionId: string | null;
  }>;
  snapshot: LoanSnapshot;
  nextPaymentDate: string;
}

export interface NetWorthBreakdown {
  totalAssets: string;
  totalLiabilities: string;
  netWorth: string;
  assetsByType: Partial<Record<AccountType, string>>;
  liabilitiesByType: Partial<Record<AccountType, string>>;
}

export interface MonthlySummary {
  income: string;
  grossExpenses: string;
  refunds: string;
  debtPayments: string;
  netExpenses: string;
  savings: string;
  savingsRatePercent: number;
  year: number;
  month: number;
}

export interface MonthlySummaryComparison {
  current: MonthlySummary;
  previous: MonthlySummary;
}

export interface CategorySpendingRow {
  categoryId: string | null;
  categoryName: string;
  amount: string;
}

export interface NetWorthTrendPoint {
  year: number;
  month: number;
  netWorth: string;
  totalAssets: string;
  totalLiabilities: string;
}

export interface IncomeExpenseTrendPoint {
  year: number;
  month: number;
  income: string;
  netExpenses: string;
  savings: string;
}

export interface DebtTrendPoint {
  year: number;
  month: number;
  totalDebt: string;
  creditCardOutstanding: string;
  loanPrincipal: string;
}

export interface CreditUtilizationRow extends CreditCardSnapshot {
  creditCardId: string;
  accountId: string;
  name: string;
}

export interface DashboardSummary {
  netWorth: NetWorthBreakdown;
  monthlyIncome: string;
  monthlyExpenses: string;
  monthlySavings: string;
  creditCardOutstanding: string;
  loanPrincipal: string;
}
