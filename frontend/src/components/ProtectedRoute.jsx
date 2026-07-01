import React from 'react';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userRolesStr = localStorage.getItem('roles');
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && userRolesStr) {
    const roles = JSON.parse(userRolesStr);
    const hasPermission = roles.some(role => allowedRoles.includes(role));
    
    if (!hasPermission) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-6">
          <div className="glass-card max-w-md p-8 rounded-2xl border-morocco-red/40">
            <h1 className="text-3xl font-extrabold text-morocco-red mb-4">Accès Refusé</h1>
            <p className="text-slate-300 mb-6">
              Votre rôle actuel ne vous donne pas l'autorisation d'accéder à ce module d'atalas ERP.
            </p>
            <button 
              onClick={() => window.location.href = '/'}
              className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition"
            >
              Retour au Tableau de Bord
            </button>
          </div>
        </div>
      );
    }
  }

  return children;
};

export default ProtectedRoute;
