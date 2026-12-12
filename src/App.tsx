import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider } from './context/I18nContext';
import { ToastProvider } from './context/ToastContext';

// Layout
import { AppLayout } from './components/AppLayout';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { UnitsPage } from './pages/UnitsPage';
import { TenantsPage } from './pages/TenantsPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { TicketDetailPage } from './pages/TicketDetailPage';
import { TechniciansPage } from './pages/TechniciansPage';
import { VendorsPage } from './pages/VendorsPage';
import { FinancePage } from './pages/FinancePage';
import { InvoicesPage } from './pages/InvoicesPage';
import { ReportsPage } from './pages/ReportsPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TenantPortalPage } from './pages/TenantPortalPage';
import { TechnicianPortalPage } from './pages/TechnicianPortalPage';

import { UserRole } from './types';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: UserRole[] }) {
  const { isAuthenticated, isLoading, currentRole } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#101B2D] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#16A6A0] animate-pulse flex items-center justify-center font-bold text-lg">
            P
          </div>
          <span className="text-xs text-slate-400 font-medium tracking-wide">
            Verifying Workspace Session...
          </span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && currentRole && !allowedRoles.includes(currentRole)) {
    if (currentRole === 'TENANT') return <Navigate to="/tenant/dashboard" replace />;
    if (currentRole === 'TECHNICIAN') return <Navigate to="/technician/dashboard" replace />;
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Marketing & Auth */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<LoginPage />} />

                {/* Operations SaaS Management Routes */}
                <Route
                  path="/app"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/app/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="properties" element={<PropertiesPage />} />
                  <Route path="properties/:propertyId" element={<PropertyDetailPage />} />
                  <Route path="units" element={<UnitsPage />} />
                  <Route path="tenants" element={<TenantsPage />} />
                  <Route path="maintenance" element={<MaintenancePage />} />
                  <Route path="maintenance/:ticketId" element={<TicketDetailPage />} />
                  <Route path="technicians" element={<TechniciansPage />} />
                  <Route path="vendors" element={<VendorsPage />} />
                  <Route path="finance" element={<FinancePage />} />
                  <Route path="invoices" element={<InvoicesPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="ai-assistant" element={<AIAssistantPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="audit-logs" element={<AuditLogsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="profile" element={<SettingsPage />} />
                </Route>

                {/* Tenant Portal Routes */}
                <Route
                  path="/tenant"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/tenant/dashboard" replace />} />
                  <Route path="dashboard" element={<TenantPortalPage />} />
                  <Route path="maintenance" element={<TenantPortalPage />} />
                  <Route path="maintenance/new" element={<TenantPortalPage />} />
                  <Route path="profile" element={<TenantPortalPage />} />
                </Route>

                {/* Technician Portal Routes */}
                <Route
                  path="/technician"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/technician/dashboard" replace />} />
                  <Route path="dashboard" element={<TechnicianPortalPage />} />
                  <Route path="jobs" element={<TechnicianPortalPage />} />
                  <Route path="jobs/:ticketId" element={<TicketDetailPage />} />
                  <Route path="profile" element={<TechnicianPortalPage />} />
                </Route>

                {/* Catch-all */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
