import React from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  FolderLock, 
  BarChart3, 
  Users2, 
  LogOut,
  Settings,
  BookOpen
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  onOpenSettings?: () => void;
}

export default function Sidebar({ onOpenSettings }: SidebarProps) {
  const { currentUser, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Tableau de bord', icon: LayoutDashboard },
    { path: '/invoices', label: 'Factures', icon: FileText },
    { path: '/clients', label: 'Clients', icon: Users },
    { path: '/services', label: 'Services', icon: BookOpen },
    { path: '/repertoire', label: 'Répertoire logistique', icon: FolderLock },
    { path: '/reports', label: 'Statistiques', icon: BarChart3 },
  ];

  return (
    <aside className="w-64 glass-panel border-r border-slate-800 h-screen fixed top-0 left-0 flex flex-col justify-between z-30 no-print">
      <div>
        {/* Brand header */}
        <Link to="/" className="p-6 border-b border-slate-800 flex items-center gap-3 cursor-pointer hover:opacity-90 transition-opacity">
          <img 
            src="/excel-logo.png" 
            alt="Excel Clearance Logo" 
            className="w-100 h-10 " 
          />
        </Link>

        {/* User profile card */}
        {currentUser && (
          <div className="p-5 mx-4 my-6 bg-slate-900/60 rounded-xl border border-slate-800/80 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center font-semibold text-indigo-300">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-sm font-semibold text-slate-200 truncate">{currentUser.name}</h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 font-medium capitalize border border-cyan-500/20 inline-block mt-0.5">
                {currentUser.role}
              </span>
            </div>
          </div>
        )}

        {/* Navigation list */}
        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/10 to-indigo-500/5 text-cyan-400 border-l-4 border-cyan-400'
                      : 'text-slate-400 hover:bg-slate-900/40 hover:text-slate-200'
                  }`
                }
              >
                <Icon className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer / Actions */}
      <div className="p-4 border-t border-slate-800 space-y-1">
        {currentUser?.role === 'admin' && onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:bg-slate-900/40 hover:text-slate-200 rounded-lg text-sm font-medium transition-all text-left"
          >
            <Settings className="w-5 h-5 text-slate-500" />
            <span>Paramètres</span>
          </button>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-rose-400 hover:bg-rose-500/10 rounded-lg text-sm font-medium transition-all text-left group"
        >
          <LogOut className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}
