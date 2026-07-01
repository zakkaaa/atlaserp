import React, { useState, useEffect } from 'react';
import { UserCheck, Check, X, ShieldAlert } from 'lucide-react';

const Approvals = () => {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const token = localStorage.getItem('token');

  const fetchPendingUsers = async () => {
    try {
      const response = await fetch('/api/auth/pending', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setUsers(data);
      } else {
        setError(data.message || 'Erreur lors du chargement.');
      }
    } catch (err) {
      setError('Impossible de se connecter.');
    }
  };

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const handleAction = async (id, action) => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/api/auth/${action}/${id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setSuccess(data.message || 'Action effectuée.');
        fetchPendingUsers();
      } else {
        setError(data.message || 'Échec de l\'opération.');
      }
    } catch (err) {
      setError('Erreur réseau.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
          <UserCheck className="w-6 h-6 text-morocco-red" />
          <span>Approbation des Comptes Utilisateurs</span>
        </h3>
        <p className="text-sm text-slate-400 mb-6">
          Tous les nouveaux utilisateurs s'inscrivent avec le statut "En attente". Un administrateur doit examiner la demande et l'approuver pour activer l'accès aux modules ERP.
        </p>

        {error && <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-sm">{error}</div>}
        {success && <div className="mb-4 p-3 rounded-lg bg-green-950/40 border border-green-500/30 text-green-400 text-sm">{success}</div>}

        <div className="space-y-4">
          {users.map((u) => (
            <div key={u.id} className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 flex justify-between items-center">
              <div>
                <p className="font-bold text-white text-base">{u.fullName} <span className="text-xs text-slate-400">(@{u.username})</span></p>
                <p className="text-xs text-slate-500 mt-1">Email: {u.email}</p>
                <p className="text-xs text-slate-500">Entreprise (Tenant): <span className="text-slate-300 font-semibold">{u.tenantName}</span></p>
                <div className="flex gap-1.5 mt-2">
                  {u.roles.map(r => (
                    <span key={r} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {r.replace('ROLE_', '')}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleAction(u.id, 'approve')}
                  className="p-2 bg-morocco-green/10 text-morocco-green border border-morocco-green/30 rounded-lg hover:bg-morocco-green/20 transition flex items-center space-x-1"
                >
                  <Check className="w-4 h-4" />
                  <span className="text-xs font-semibold">Approuver</span>
                </button>
                <button
                  onClick={() => handleAction(u.id, 'reject')}
                  className="p-2 bg-morocco-red/10 text-morocco-red border border-morocco-red/30 rounded-lg hover:bg-morocco-red/20 transition flex items-center space-x-1"
                >
                  <X className="w-4 h-4" />
                  <span className="text-xs font-semibold">Rejeter</span>
                </button>
              </div>
            </div>
          ))}

          {users.length === 0 && (
            <div className="text-center py-8 text-slate-500 border border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center">
              <ShieldAlert className="w-10 h-10 text-slate-600 mb-2" />
              <p>Aucune demande d'approbation en attente.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Approvals;
