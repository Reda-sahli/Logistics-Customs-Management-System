import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import SettingsModal from './components/SettingsModal';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import InvoicesPage from './pages/InvoicesPage';
import InvoiceViewPage from './pages/InvoiceViewPage';
import InvoiceFormPage from './pages/InvoiceFormPage';
import ClientsPage from './pages/ClientsPage';
import ServicesPage from './pages/ServicesPage';
import RepertoirePage from './pages/RepertoirePage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, authLoading } = useApp();
  const location = useLocation();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-semibold">
        Chargement de la session...
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex print:bg-white print:text-black">
      {/* Navigation Sidebar */}
      <Sidebar onOpenSettings={() => setIsSettingsOpen(true)} />

      {/* Main page wrapper */}
      <main className="flex-1 ml-64 p-8 min-h-screen overflow-x-hidden print:ml-0 print:p-0">
        {children}
      </main>

      {/* Global system settings modal */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedLayout>
            <DashboardPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/invoices"
        element={
          <ProtectedLayout>
            <InvoicesPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/invoices/:id"
        element={
          <ProtectedLayout>
            <InvoiceViewPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/invoices/new"
        element={
          <ProtectedLayout>
            <InvoiceFormPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/invoices/:id/edit"
        element={
          <ProtectedLayout>
            <InvoiceFormPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/clients"
        element={
          <ProtectedLayout>
            <ClientsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/services"
        element={
          <ProtectedLayout>
            <ServicesPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/repertoire"
        element={
          <ProtectedLayout>
            <RepertoirePage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedLayout>
            <ReportsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedLayout>
            <UsersPage />
          </ProtectedLayout>
        }
      />

      {/* Fallback redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
