import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Lock, Mail, User as UserIcon, HelpCircle } from 'lucide-react';

const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [selectedRole, setSelectedRole] = useState('ROLE_COMMERCIAL');
  
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        localStorage.setItem('roles', JSON.stringify(data.roles));
        localStorage.setItem('tenantId', data.tenantId || '');
        navigate('/');
      } else {
        setError(data.message || 'Échec de la connexion.');
      }
    } catch (err) {
      setError("Impossible de contacter le serveur d'authentification.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          fullName,
          tenantName,
          roles: [selectedRole]
        })
      });
      const data = await response.json();
      if (response.ok) {
        setMessage(data.message || 'Inscription réussie. En attente de validation.');
        setIsRegister(false);
        // Clear fields
        setUsername('');
        setPassword('');
        setEmail('');
        setFullName('');
        setTenantName('');
      } else {
        setError(data.message || "Échec de l'inscription.");
      }
    } catch (err) {
      setError("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-morocco-red/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-morocco-green/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-lg glass-card rounded-3xl p-10 animate-fade-in z-10 relative">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-morocco-red to-red-500 flex items-center justify-center shadow-xl shadow-morocco-red/20 mb-4">
            <Building2 className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            atalas<span className="text-morocco-red">ERP</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1 text-center">
            {isRegister 
              ? 'Créez votre compte ERP marocain' 
              : 'Connectez-vous à votre espace professionnel'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 p-4 rounded-xl bg-green-950/40 border border-green-500/30 text-green-400 text-sm">
            {message}
          </div>
        )}

        <form onSubmit={isRegister ? handleRegister : handleLogin} className="space-y-5">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Nom Complet</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-3.5 h-5 w-5 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Ex: Yassine Benjelloun"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-morocco-red rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Adresse Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 h-5 w-5 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="Ex: yassine@entreprise.ma"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-morocco-red rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Raison Sociale (Tenant)</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-3.5 h-5 w-5 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Ex: Al Mada Sarl"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-morocco-red rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Rôle Souhaité</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-morocco-red rounded-xl py-3 px-4 text-white focus:outline-none transition"
                >
                  <option value="ROLE_COMMERCIAL">Commercial</option>
                  <option value="ROLE_COMPTABLE">Comptable</option>
                  <option value="ROLE_FINANCIER">Financier</option>
                  <option value="ROLE_RH">Ressources Humaines</option>
                  <option value="ROLE_GERANT_LOGISTIQUE">Responsable Logistique</option>
                  <option value="ROLE_CEO">Directeur Général (CEO)</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Nom d'utilisateur</label>
            <div className="relative">
              <UserIcon className="absolute left-4 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                required
                placeholder="Ex: ybenjelloun"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 focus:border-morocco-red rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 focus:border-morocco-red rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-morocco-red to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-bold shadow-lg shadow-morocco-red/10 transition transform active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Chargement...' : (isRegister ? "S'inscrire" : 'Se connecter')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setMessage('');
            }}
            className="text-sm font-medium text-slate-400 hover:text-white transition"
          >
            {isRegister 
              ? 'Déjà inscrit ? Connectez-vous' 
              : "Nouveau ? Demander un accès ERP"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
