import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { CatalogoPage } from './pages/CatalogoPage';
import { LivesPage } from './pages/LivesPage';
import { LiveConsolePage } from './pages/LiveConsolePage';
import { DespachosPage } from './pages/DespachosPage';
import { ReporteLivePage } from './pages/ReporteLivePage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/catalogo" element={<CatalogoPage />} />
            <Route path="/lives" element={<LivesPage />} />
            <Route path="/lives/:id/consola" element={<LiveConsolePage />} />
            <Route path="/lives/:id/reporte" element={<ReporteLivePage />} />
            <Route path="/despachos" element={<DespachosPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;