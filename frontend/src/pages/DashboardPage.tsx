import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  CheckCircle2, 
  Users, 
  BookOpen, 
  Clock, 
  AlertTriangle,
  ArrowRight,
  Plus
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { useApp, api } from '../context/AppContext';
import { formatCurrency } from '../utils/invoice-utils';
import type { Invoice } from '../types';

export default function DashboardPage() {
  const { clients, services, invoices, refreshInvoices, currentUser } = useApp();
  const navigate = useNavigate();
  const [summary, setSummary] = useState({
    totalCaTTC: 0,
    paidInvoices: 0,
    activeClients: 0,
    activeServices: 0,
    pendingInvoices: 0,
    overdueInvoices: 0
  });
  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const reportRes = await api.get('/reports/summary');
        const sum = reportRes.data;
        const total = sum.totalInvoices || 1;
        const paid = sum.paidInvoices || 0;

        // Fetch status breakdown for pending/overdue counts
        const statusRes = await api.get('/reports/by-status');
        const statusRows = statusRes.data || [];
        const pendingRow = statusRows.find((r: any) => r.status === 'pending');
        const overdueRow = statusRows.find((r: any) => r.status === 'overdue');
        
        setSummary({
          totalCaTTC: sum.totalCaTTC || 0,
          paidInvoices: paid,
          activeClients: sum.activeClients || 0,
          activeServices: sum.activeServices || 0,
          pendingInvoices: pendingRow ? pendingRow.count : 0,
          overdueInvoices: overdueRow ? overdueRow.count : 0
        });

        // Load recent invoices
        const invRes = await api.get('/invoices?limit=6');
        const fetchedInvoices = invRes.data.invoices || [];
        setRecentInvoices(fetchedInvoices);

        // Chart Data - last 6 invoices reversed
        const data = fetchedInvoices
          .slice(0, 6)
          .reverse()
          .map((inv: Invoice) => ({
            number: inv.number.substring(6), // last 5 digits
            total: parseFloat(inv.total_ttc as any) || 0
          }));
        setChartData(data);
      } catch (err) {
        console.error('Failed to load dashboard summaries:', err);
      }
    }

    loadDashboardData();
  }, [invoices, clients, services]);

  const stats = [
    { label: 'Chiffre d\'Affaires (TTC)', value: `${summary.totalCaTTC.toLocaleString('fr-MA')} MAD`, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Factures Payées', value: summary.paidInvoices, icon: CheckCircle2, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'En Attente', value: summary.pendingInvoices, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'En Retard', value: summary.overdueInvoices, icon: AlertTriangle, color: 'text-rose-400', bg: 'bg-rose-500/10' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'pending': return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'overdue': return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'paid': return 'Payée';
      case 'pending': return 'En attente';
      case 'overdue': return 'En retard';
      default: return status;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Tableau de bord</h1>
          <p className="text-slate-400 mt-1 text-sm">Vue d'ensemble de vos opérations logistiques et factures</p>
        </div>
        <div className="flex gap-3">
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => navigate('/users')}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-slate-300 font-semibold text-sm transition cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Gérer les Utilisateurs</span>
            </button>
          )}
          <button
            onClick={() => navigate('/invoices/new')}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle Facture</span>
          </button>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{stat.label}</p>
                <h3 className="text-2xl font-bold text-slate-100 font-title">{stat.value}</h3>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Graph + Invoices Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart Column */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-100 font-title mb-1">Activité de facturation</h3>
            <p className="text-xs text-slate-400 mb-6">Montants TTC des 6 dernières factures (MAD)</p>
          </div>
          
          <div className="h-64 w-full">
            {chartData.length > 0 ? (
           <ResponsiveContainer width="100%" height="100%">
  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
    <defs>
      <linearGradient id="colorBtc" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9}/>
        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.5}/>
      </linearGradient>
    </defs>
    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
    <XAxis dataKey="number" stroke="#023274" fontSize={11} tickLine={false} />
    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
    <Tooltip 
      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc' }}
      labelStyle={{ fontWeight: 'bold', color: '#6366f1' }}
      formatter={(value: number) => [`${value.toLocaleString('fr-MA')} MAD`, 'Montant TTC']}
    />
    <Bar 
      dataKey="total" 
      name="Montant TTC" 
      fill="#6366f1"
      radius={[4, 4, 0, 0]} 
      maxBarSize={45}
    />
  </BarChart>
</ResponsiveContainer>

            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Aucune facture enregistrée.
              </div>
            )}
          </div>
        </div>

        {/* Status Breakdown / Recent Invoices */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-100 font-title">Factures Récentes</h3>
            <button 
              onClick={() => navigate('/invoices')} 
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
            >
              <span>Toutes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {recentInvoices.length > 0 ? (
              recentInvoices.slice(0, 5).map((inv) => (
                <div 
                  key={inv.id}
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                  className="p-4 bg-slate-900/40 border border-slate-800/60 rounded-xl hover:border-slate-700/60 hover:bg-slate-900/60 cursor-pointer transition flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-300 block">{inv.number}</span>
                    <span className="text-[11px] text-slate-500 block truncate max-w-[150px]">{inv.client_name}</span>
                  </div>
                  <div className="text-right space-y-1.5">
                    <span className="text-xs font-extrabold text-slate-200 block">
                      {parseFloat(inv.total_ttc as any).toLocaleString('fr-MA')} MAD
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${getStatusColor(inv.status)}`}>
                      {getStatusLabel(inv.status)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Aucune facture récente.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
