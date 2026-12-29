import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';

import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LaunchSplash } from './components/LaunchSplash';

import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ClaimsListPage } from './pages/ClaimsListPage';
import { ClaimCreatePage } from './pages/ClaimCreatePage';
import { ClaimDetailPage } from './pages/ClaimDetailPage';
import { ClaimDocumentsPage } from './pages/ClaimDocumentsPage';
import { ClaimRiskPage } from './pages/ClaimRiskPage';
import { InvestigationsPage } from './pages/InvestigationsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { AdminPage } from './pages/AdminPage';

const STAFF_ROLES = ['ROLE_CLAIM_OFFICER', 'ROLE_FRAUD_INVESTIGATOR', 'ROLE_ADMIN'];
const SIU_ROLES = ['ROLE_FRAUD_INVESTIGATOR', 'ROLE_ADMIN'];
const CLAIM_CREATE_ROLES = ['ROLE_CUSTOMER', 'ROLE_ADMIN'];

const ProtectedLayout = ({ children, requiredRole = null, allowedRoles = null }) => {
  const { user, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole && user.role !== 'ROLE_ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="layout-container">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="main-content">
        <Navbar onToggleMenu={() => setMobileMenuOpen((v) => !v)} />
        <main key={location.pathname} className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

const AppShell = () => {
  const { loading } = useAuth();
  const [showSplash, setShowSplash] = useState(() => !sessionStorage.getItem('dcare_splash_seen'));

  const handleSplashFinish = () => {
    sessionStorage.setItem('dcare_splash_seen', '1');
    setShowSplash(false);
  };

  return (
    <>
      {showSplash && <LaunchSplash ready={!loading} onFinish={handleSplashFinish} />}
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/dashboard" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />
          <Route path="/claims" element={<ProtectedLayout><ClaimsListPage /></ProtectedLayout>} />
          <Route
            path="/claims/new"
            element={<ProtectedLayout allowedRoles={CLAIM_CREATE_ROLES}><ClaimCreatePage /></ProtectedLayout>}
          />
          <Route path="/claims/:id" element={<ProtectedLayout><ClaimDetailPage /></ProtectedLayout>} />
          <Route path="/claims/:id/documents" element={<ProtectedLayout><ClaimDocumentsPage /></ProtectedLayout>} />
          <Route
            path="/claims/:id/risk"
            element={<ProtectedLayout allowedRoles={STAFF_ROLES}><ClaimRiskPage /></ProtectedLayout>}
          />

          <Route
            path="/investigations"
            element={<ProtectedLayout allowedRoles={SIU_ROLES}><InvestigationsPage /></ProtectedLayout>}
          />
          <Route
            path="/analytics"
            element={<ProtectedLayout allowedRoles={STAFF_ROLES}><AnalyticsPage /></ProtectedLayout>}
          />
          <Route
            path="/audit-logs"
            element={<ProtectedLayout requiredRole="ROLE_ADMIN"><AuditLogsPage /></ProtectedLayout>}
          />
          <Route
            path="/admin"
            element={<ProtectedLayout requiredRole="ROLE_ADMIN"><AdminPage /></ProtectedLayout>}
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
