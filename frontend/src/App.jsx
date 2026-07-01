import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Comptabilite from './pages/Comptabilite';
import HR from './pages/HR';
import Logistique from './pages/Logistique';
import Approvals from './pages/Approvals';
import IaInsights from './pages/IaInsights';

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />

        {/* Protected Dashboard Layout Routes */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/comptabilite" 
          element={
            <ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_COMPTABLE', 'ROLE_FINANCIER', 'ROLE_CEO']}>
              <Layout>
                <Comptabilite />
              </Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/rh" 
          element={
            <ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_RH', 'ROLE_CEO']}>
              <Layout>
                <HR />
              </Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/logistique" 
          element={
            <ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_GERANT_LOGISTIQUE', 'ROLE_COMMERCIAL', 'ROLE_CEO']}>
              <Layout>
                <Logistique />
              </Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/ia" 
          element={
            <ProtectedRoute allowedRoles={['ROLE_ADMIN', 'ROLE_COMPTABLE', 'ROLE_FINANCIER', 'ROLE_GERANT_LOGISTIQUE', 'ROLE_CEO']}>
              <Layout>
                <IaInsights />
              </Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/approvals" 
          element={
            <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
              <Layout>
                <Approvals />
              </Layout>
            </ProtectedRoute>
          } 
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
