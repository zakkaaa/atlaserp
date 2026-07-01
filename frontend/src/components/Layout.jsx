import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BookOpen, 
  Users, 
  Package, 
  LogOut, 
  UserCheck, 
  Building2,
  FolderOpen,
  Sparkles
} from 'lucide-react';

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem('username') || 'Utilisateur';
  const roles = JSON.parse(localStorage.getItem('roles') || '[]');
  const hasRole = (role) => roles.includes(role);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const navItems = [
    { name: 'Tableau de Bord', path: '/', icon: LayoutDashboard, roles: ['ROLE_ADMIN', 'ROLE_RH', 'ROLE_COMPTABLE', 'ROLE_FINANCIER', 'ROLE_GERANT_LOGISTIQUE', 'ROLE_COMMERCIAL', 'ROLE_CEO'] },
    { name: 'Comptabilité', path: '/comptabilite', icon: BookOpen, roles: ['ROLE_ADMIN', 'ROLE_COMPTABLE', 'ROLE_FINANCIER', 'ROLE_CEO'] },
    { name: 'Ressources Humaines', path: '/rh', icon: Users, roles: ['ROLE_ADMIN', 'ROLE_RH', 'ROLE_CEO'] },
    { name: 'Stock & Logistique', path: '/logistique', icon: Package, roles: ['ROLE_ADMIN', 'ROLE_GERANT_LOGISTIQUE', 'ROLE_COMMERCIAL', 'ROLE_CEO'] },
    { name: 'IA & Intelligence', path: '/ia', icon: Sparkles, roles: ['ROLE_ADMIN', 'ROLE_COMPTABLE', 'ROLE_FINANCIER', 'ROLE_GERANT_LOGISTIQUE', 'ROLE_CEO'] },
    { name: 'Approbation Rôles', path: '/admin/approvals', icon: UserCheck, roles: ['ROLE_ADMIN'] },
  ];

  const visibleNavItems = navItems.filter(item => 
    item.roles.some(role => hasRole(role))
  );

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
            <Building2 className="w-8 h-8 text-morocco-red" />
            <div>
              <span className="text-xl font-bold tracking-wider text-white">atalas<span className="text-morocco-red">ERP</span></span>
              <p className="text-[10px] text-slate-400">Maroc Edition</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-2">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition duration-150 ${
                    isActive 
                      ? 'bg-morocco-red text-white shadow-lg shadow-morocco-red/20' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Info / LogOut */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center space-x-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-morocco-green border border-morocco-green/30">
              {username.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-white truncate max-w-[140px]">{username}</p>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {roles.map(r => (
                  <span key={r} className="text-[8px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400">
                    {r.replace('ROLE_', '')}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-800/40 rounded-xl transition"
          >
            <LogOut className="w-5 h-5 text-morocco-red" />
            <span className="text-sm font-medium">Se déconnecter</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="h-16 glass-panel border-b border-slate-800 flex items-center justify-between px-8">
          <h2 className="text-lg font-bold text-white">
            {navItems.find(i => i.path === location.pathname)?.name || 'ERP'}
          </h2>
          <div className="flex items-center space-x-4">
            <span className="text-xs px-2.5 py-1 rounded-full bg-morocco-green/10 text-morocco-green border border-morocco-green/20 font-semibold">
              Mode Multi-Tenant Scoped
            </span>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
