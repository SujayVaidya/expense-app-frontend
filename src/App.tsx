import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import AccountsPage from '@/pages/AccountsPage';
import AccountDetailPage from '@/pages/AccountDetailPage';
import TransactionsPage from '@/pages/TransactionsPage';
import CategoriesPage from '@/pages/CategoriesPage';
import CreditCardsPage from '@/pages/CreditCardsPage';
import CreditCardDetailPage from '@/pages/CreditCardDetailPage';
import LoansPage from '@/pages/LoansPage';
import LoanDetailPage from '@/pages/LoanDetailPage';

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route
        path="/dashboard"
        element={
          <Protected>
            <DashboardPage />
          </Protected>
        }
      />
      <Route
        path="/accounts"
        element={
          <Protected>
            <AccountsPage />
          </Protected>
        }
      />
      <Route
        path="/accounts/:id"
        element={
          <Protected>
            <AccountDetailPage />
          </Protected>
        }
      />
      <Route
        path="/transactions"
        element={
          <Protected>
            <TransactionsPage />
          </Protected>
        }
      />
      <Route
        path="/categories"
        element={
          <Protected>
            <CategoriesPage />
          </Protected>
        }
      />
      <Route
        path="/credit-cards"
        element={
          <Protected>
            <CreditCardsPage />
          </Protected>
        }
      />
      <Route
        path="/credit-cards/:id"
        element={
          <Protected>
            <CreditCardDetailPage />
          </Protected>
        }
      />
      <Route
        path="/loans"
        element={
          <Protected>
            <LoansPage />
          </Protected>
        }
      />
      <Route
        path="/loans/:id"
        element={
          <Protected>
            <LoanDetailPage />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
