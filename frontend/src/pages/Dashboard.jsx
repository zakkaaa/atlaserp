import React from 'react';
import { Building2, Sparkles, TrendingUp, AlertCircle, Calendar } from 'lucide-react';

const Dashboard = () => {
  const username = localStorage.getItem('username');
  const roles = JSON.parse(localStorage.getItem('roles') || '[]');

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Card */}
      <div className="glass-card p-8 rounded-3xl relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-morocco-green/5">
        <div className="absolute right-10 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none">
          <Building2 className="w-40 h-40 text-morocco-green" />
        </div>
        <div className="flex items-center space-x-3 text-morocco-green mb-2">
          <Sparkles className="w-5 h-5" />
          <span className="text-xs font-bold tracking-widest uppercase">Bienvenue sur atalas ERP</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white">Bonjour, {username} !</h1>
        <p className="text-slate-400 mt-2 max-w-xl">
          Votre espace de travail est configuré selon vos rôles. Accédez aux modules via la barre latérale gauche.
        </p>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Trésorerie Actuelle</p>
          <p className="text-3xl font-bold text-white mt-2">452,800.00 <span className="text-sm font-semibold text-morocco-green">MAD</span></p>
          <div className="flex items-center space-x-2 text-morocco-green text-xs font-semibold mt-4">
            <TrendingUp className="w-4 h-4" />
            <span>+12.4% ce mois</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Effectif Salariés</p>
          <p className="text-3xl font-bold text-white mt-2">24</p>
          <div className="text-slate-500 text-xs font-semibold mt-4">
            1 départ - 3 nouvelles candidatures
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl">
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Taux TVA Réformé</p>
          <p className="text-3xl font-bold text-morocco-green mt-2">10% / 20%</p>
          <div className="text-slate-500 text-xs font-semibold mt-4">
            Conforme Loi de Finances 2026
          </div>
        </div>
      </div>

      {/* Notifications & Dynamic alert board */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6 rounded-2xl">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-morocco-red" />
            <span>Notifications ERP</span>
          </h3>
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-start space-x-3">
              <div className="w-2 h-2 rounded-full bg-morocco-red mt-1.5"></div>
              <div>
                <p className="text-sm font-semibold text-white">Déclaration TVA Trimestrielle</p>
                <p className="text-xs text-slate-400 mt-0.5">Échéance de soumission DGI SIMPL dans 15 jours.</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-start space-x-3">
              <div className="w-2 h-2 rounded-full bg-morocco-green mt-1.5"></div>
              <div>
                <p className="text-sm font-semibold text-white">Calcul de la Paie disponible</p>
                <p className="text-xs text-slate-400 mt-0.5">La paie du mois en cours est prête à être calculée et comptabilisée.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-morocco-green" />
            <span>Calendrier de conformité</span>
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-800">
              <span className="text-sm text-slate-300">Télédéclaration CNSS Damancom</span>
              <span className="text-xs text-slate-400">Mensuel (avant le 10)</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-800">
              <span className="text-sm text-slate-300">Retenue à la source (Acompte)</span>
              <span className="text-xs text-slate-400">Mensuel (avant le 15)</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-800">
              <span className="text-sm text-slate-300">Paiement TVA (DGI SIMPL)</span>
              <span className="text-xs text-slate-400">Trimestriel / Mensuel</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
