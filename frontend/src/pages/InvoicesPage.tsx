import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Eye, 
  Edit, 
  Trash2, 
  Plus, 
  ChevronLeft, 
  ChevronRight,
  SlidersHorizontal,
  ChevronDown,
  ArrowUpDown
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Invoice } from '../types';

type SortField = 'number' | 'client_name' | 'date' | 'total_ttc' | 'status';
type SortOrder = 'asc' | 'desc';

export default function InvoicesPage() {
  const { deleteInvoice, patchInvoiceStatus, currentUser } = useApp();
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);

  // Sorting states
  const [sortField, setSortField] = useState<SortField>('number');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const { refreshInvoices } = useApp();

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const data = await refreshInvoices(search, statusFilter, page, 10);
      let list = data.invoices || [];

      // Sort client side since backend gets standard list
      list.sort((a: any, b: any) => {
        let aVal = a[sortField];
        let bVal = b[sortField];

        // Format dates or currency if needed
        if (sortField === 'date') {
          aVal = new Date(aVal).getTime();
          bVal = new Date(bVal).getTime();
        } else if (sortField === 'total_ttc') {
          aVal = parseFloat(aVal);
          bVal = parseFloat(bVal);
        } else {
          aVal = String(aVal).toLowerCase();
          bVal = String(bVal).toLowerCase();
        }

        if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });

      setInvoices(list);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.totalItems || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, [search, statusFilter, page, sortField, sortOrder]);

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await patchInvoiceStatus(id, status);
      // update state
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: status as any } : inv));
    } catch (err) {
      console.error('Failed to change status:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Voulez-vous vraiment supprimer cette facture définitivement ?')) {
      try {
        await deleteInvoice(id);
        loadInvoices();
      } catch (err) {
        console.error('Failed to delete invoice:', err);
      }
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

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
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Factures</h1>
          <p className="text-slate-400 mt-1 text-sm">Gérez et éditez vos factures clients</p>
        </div>
        <button
          onClick={() => navigate('/invoices/new')}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Créer une facture</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Rechercher par N° facture, client ou ICE..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 text-sm transition"
          />
        </div>

        <div className="flex gap-4">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 text-sm focus:outline-none focus:border-cyan-500 appearance-none pr-10 cursor-pointer min-w-[150px]"
            >
              <option value="">Tous les statuts</option>
              <option value="paid">Payées</option>
              <option value="pending">En attente</option>
              <option value="overdue">En retard</option>
            </select>
            <ChevronDown className="absolute right-3.5 top-4 w-4 h-4 text-slate-500 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/40">
                <th onClick={() => handleSort('number')} className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <div className="flex items-center gap-1.5">
                    <span>N° Facture</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </th>
                <th onClick={() => handleSort('client_name')} className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <div className="flex items-center gap-1.5">
                    <span>Client</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </th>
                <th onClick={() => handleSort('date')} className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <div className="flex items-center gap-1.5">
                    <span>Date d'émission</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </th>
                <th onClick={() => handleSort('total_ttc')} className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <div className="flex items-center gap-1.5">
                    <span>Montant TTC</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </th>
                <th onClick={() => handleSort('status')} className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <div className="flex items-center gap-1.5">
                    <span>Statut</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </div>
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm">
                    Chargement des factures...
                  </td>
                </tr>
              ) : invoices.length > 0 ? (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-900/30 transition">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-200 whitespace-nowrap">{inv.number}</td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      <div className="font-medium">{inv.client_name}</div>
                      {inv.client_ice && <div className="text-[10px] text-slate-500 mt-0.5">ICE: {inv.client_ice}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {new Date(inv.date).toLocaleDateString('fr-MA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-200 whitespace-nowrap">
                      {parseFloat(inv.total_ttc as any).toLocaleString('fr-MA')} MAD
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="relative inline-block">
                        <select
                          value={inv.status}
                          onChange={(e) => handleStatusChange(inv.id, e.target.value)}
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold focus:outline-none cursor-pointer appearance-none pr-6 ${getStatusColor(inv.status)}`}
                        >
                          <option value="paid">Payée</option>
                          <option value="pending">En attente</option>
                          <option value="overdue">En retard</option>
                        </select>
                        <ChevronDown className="absolute right-1.5 top-1.5 w-3 h-3 text-current pointer-events-none" />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => navigate(`/invoices/${inv.id}`)}
                          title="Visualiser"
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => navigate(`/invoices/${inv.id}/edit`)}
                          title="Modifier"
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => handleDelete(inv.id)}
                            title="Supprimer"
                            className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm">
                    Aucune facture trouvée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 bg-slate-900/20 flex justify-between items-center text-sm text-slate-400">
            <span>Affichage de {invoices.length} sur {totalItems} factures</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                disabled={page === 1}
                className="p-2 rounded-lg border border-slate-800 hover:bg-slate-950/40 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="flex items-center px-3 font-semibold text-slate-200">
                Page {page} sur {totalPages}
              </span>
              <button
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                disabled={page === totalPages}
                className="p-2 rounded-lg border border-slate-800 hover:bg-slate-950/40 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
