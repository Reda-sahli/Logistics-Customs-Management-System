import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  BarChart, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Download,
  AlertCircle
} from 'lucide-react';
import { useApp, api } from '../context/AppContext';
import type { Client } from '../types';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

export default function ClientsPage() {
  const { deleteClient, addClient, updateClient, currentUser } = useApp();

  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);

  // Form Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editClientId, setEditClientId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formIce, setFormIce] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formStatus, setFormStatus] = useState<'active' | 'inactive'>('active');
  const [formError, setFormError] = useState('');

  // Activity Modal state
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [activeClientActivity, setActiveClientActivity] = useState<any>(null);
  const [activityPeriod, setActivityPeriod] = useState('all');

  const { refreshClients } = useApp();

  const loadClients = async () => {
    setLoading(true);
    try {
      const data = await refreshClients(search, page, 10);
      setClients(data.clients || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.totalItems || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, [search, page]);

  // Handle slide-over panel open
  const openDrawer = (client?: Client) => {
    setFormError('');
    if (client) {
      setEditClientId(client.id);
      setFormName(client.name);
      setFormIce(client.ice || '');
      setFormEmail(client.email);
      setFormPhone(client.phone);
      setFormAddress(client.address);
      setFormCity(client.city);
      setFormStatus(client.status);
    } else {
      setEditClientId(null);
      setFormName('');
      setFormIce('');
      setFormEmail('');
      setFormPhone('');
      setFormAddress('');
      setFormCity('');
      setFormStatus('active');
    }
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formName) {
      setFormError('Le nom de l\'entreprise est obligatoire.');
      return;
    }

    if (formIce && formIce.length !== 15) {
      setFormError('L\'ICE doit comporter exactement 15 chiffres.');
      return;
    }

    const payload = {
      name: formName,
      ice: formIce || undefined,
      email: formEmail,
      phone: formPhone,
      address: formAddress,
      city: formCity,
      status: formStatus
    };

    try {
      if (editClientId !== null) {
        await updateClient(editClientId, payload);
      } else {
        await addClient(payload);
      }
      setIsDrawerOpen(false);
      loadClients();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Erreur de sauvegarde.');
    }
  };

  const handleDeleteClient = async (id: number) => {
    if (window.confirm('Voulez-vous vraiment supprimer ce client ? Toutes ses factures seront détachées.')) {
      try {
        await deleteClient(id);
        loadClients();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Activity Report Modal operations
  const openActivityReport = async (client: Client) => {
    setIsActivityOpen(true);
    await fetchActivityDetails(client.id, 'all');
  };

  const fetchActivityDetails = async (clientId: number, period: string) => {
    try {
      const res = await api.get(`/clients/${clientId}/activity?period=${period}`);
      setActiveClientActivity(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePeriodChange = async (period: string) => {
    setActivityPeriod(period);
    if (activeClientActivity?.client?.id) {
      await fetchActivityDetails(activeClientActivity.client.id, period);
    }
  };

  const handleDownloadClientExcel = async () => {
    if (!activeClientActivity?.client?.id) return;
    try {
      const client = activeClientActivity.client;
      const invoices = activeClientActivity.invoices || [];
      const summary = activeClientActivity.summary || {};
      
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Financial Dashboard';
      workbook.created = new Date();
      
      const sheet = workbook.addWorksheet('Historique d\'Activité');
      
      // Title
      const titleRow = sheet.addRow([`HISTORIQUE D'ACTIVITÉ : ${client.name}`]);
      sheet.mergeCells(`A${titleRow.number}:H${titleRow.number}`);
      titleRow.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow.height = 40;
      titleRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
      
      sheet.addRow([]);
      
      // Client Details
      const addMetaRow = (label1: string, val1: any, label2: string, val2: any) => {
        const row = sheet.addRow([label1, val1, label2, val2, '', '', '', '']);
        row.getCell(1).font = { name: 'Arial', size: 10, bold: true };
        row.getCell(3).font = { name: 'Arial', size: 10, bold: true };
        row.height = 20;
      };
      
      addMetaRow('ICE', client.ice || 'N/A', 'Téléphone', client.phone || 'N/A');
      addMetaRow('Email', client.email || 'N/A', 'Ville', client.city || 'N/A');
      addMetaRow('Adresse', client.address || 'N/A', 'Statut', client.status === 'active' ? 'Actif' : 'Inactif');
      
      sheet.addRow([]);
      
      // Financial Summary
      const sumHeader = sheet.addRow(['RÉSUMÉ DE LA PÉRIODE']);
      sheet.mergeCells(`A${sumHeader.number}:D${sumHeader.number}`);
      sumHeader.getCell(1).font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FF1E293B' } };
      
      const addStatRow = (label: string, value: any) => {
        const row = sheet.addRow([label, value, '', '', '', '', '', '']);
        row.getCell(1).font = { name: 'Arial', size: 10, bold: true };
        row.getCell(2).alignment = { horizontal: 'right' };
        row.height = 22;
        row.eachCell((cell, colNum) => {
          if (colNum <= 2) {
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
              left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
              bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
              right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
            };
          }
        });
      };
      
      addStatRow('Chiffre d\'Affaires Total (TTC)', `${parseFloat(summary.totalCaTTC || '0').toLocaleString('fr-FR')} MAD`);
      addStatRow('Nombre de Factures', summary.totalInvoices || 0);
      addStatRow('Factures Payées', summary.paidCount || 0);
      addStatRow('Factures En Attente / Retard', `${summary.pendingCount || 0} / ${summary.overdueCount || 0}`);
      
      sheet.addRow([]);
      sheet.addRow([]);
      
      // Invoices Table Title
      const tableTitle = sheet.addRow(['HISTORIQUE DE FACTURATION']);
      sheet.mergeCells(`A${tableTitle.number}:H${tableTitle.number}`);
      tableTitle.getCell(1).font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF1E293B' } };
      
      const headers = [
        'N° Facture', 'Date', 'Montant HT (MAD)', 'Taxe Régionale (MAD)', 
        'TVA 20% (MAD)', 'TVA 10% (MAD)', 'Total TTC (MAD)', 'Statut'
      ];
      const headerRow = sheet.addRow(headers);
      headerRow.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
      headerRow.height = 26;
      headerRow.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1E293B' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });
      
      const getStatusLabel = (status: string) => {
        switch (status) {
          case 'paid': return 'Payée';
          case 'pending': return 'En attente';
          case 'overdue': return 'En retard';
          default: return status;
        }
      };
      
      invoices.forEach((inv: any, idx: number) => {
        const formattedDate = inv.date ? new Date(inv.date).toLocaleDateString('fr-FR') : '';
        const row = sheet.addRow([
          inv.number,
          formattedDate,
          parseFloat(inv.amount || '0'),
          parseFloat(inv.tax_regional || '0'),
          parseFloat(inv.tva || '0'),
          parseFloat(inv.tva_10 || '0'),
          parseFloat(inv.total_ttc || '0'),
          getStatusLabel(inv.status)
        ]);
        
        row.height = 22;
        row.alignment = { vertical: 'middle' };
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(2).alignment = { horizontal: 'center' };
        row.getCell(3).alignment = { horizontal: 'right' };
        row.getCell(4).alignment = { horizontal: 'right' };
        row.getCell(5).alignment = { horizontal: 'right' };
        row.getCell(6).alignment = { horizontal: 'right' };
        row.getCell(7).alignment = { horizontal: 'right' };
        row.getCell(8).alignment = { horizontal: 'center' };
        
        row.getCell(3).numFmt = '#,##0.00';
        row.getCell(4).numFmt = '#,##0.00';
        row.getCell(5).numFmt = '#,##0.00';
        row.getCell(6).numFmt = '#,##0.00';
        row.getCell(7).numFmt = '#,##0.00';
        
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
          if (idx % 2 === 0) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          }
        });
      });
      
      sheet.columns.forEach((col) => {
        col.width = 16;
      });
      sheet.getColumn(1).width = 18;
      
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      const safeName = (client.name || 'client').replace(/[^a-zA-Z0-9_-]/g, '_');
      saveAs(blob, `historique_${safeName}.xlsx`);
    } catch (err) {
      console.error('Excel export failed:', err);
      alert('Erreur lors de l\'export Excel.');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Clients</h1>
          <p className="text-slate-400 mt-1 text-sm">Gérez vos clients logistiques et consultez leurs historiques d'activité</p>
        </div>
        <button
          onClick={() => openDrawer()}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Créer un client</span>
        </button>
      </div>

      {/* Filter and search */}
      <div className="p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl flex items-center justify-between">
        <div className="flex-1 relative max-w-md">
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Rechercher par nom de client..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 text-sm transition"
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/40">
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Client / ICE</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Téléphone & Ville</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Nombre Factures</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm">Chargement des clients...</td>
                </tr>
              ) : clients.length > 0 ? (
                clients.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-900/30 transition">
                    <td className="px-6 py-4 text-sm">
                      <div className="font-semibold text-slate-300">{c.name}</div>
                      {c.ice && <div className="text-[10px] text-slate-500 mt-0.5">ICE: {c.ice}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      <div>{c.phone || 'N/A'}</div>
                      <div className="text-xs text-slate-500">{c.city}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300 font-medium">{c.totalInvoices}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                        c.status === 'active' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}>
                        {c.status === 'active' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => openActivityReport(c)}
                          title="Rapport d'Activité"
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition"
                        >
                          <BarChart className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openDrawer(c)}
                          title="Modifier"
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => handleDeleteClient(c.id)}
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
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm">Aucun client trouvé.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 bg-slate-900/20 flex justify-between items-center text-sm text-slate-400">
            <span>Affichage de {clients.length} sur {totalItems} clients</span>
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

      {/* Centered Modal for client create/edit */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-slate-800 flex flex-col justify-between max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div>
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/40">
                <h3 className="text-lg font-bold text-slate-100 font-title">
                  {editClientId ? 'Modifier le client' : 'Créer un nouveau client'}
                </h3>
                <button onClick={closeDrawer} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveClient} className="p-6 space-y-4">
                {formError && (
                  <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Raison sociale *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Numéro ICE (15 chiffres)</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={formIce}
                    onChange={(e) => setFormIce(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Adresse Email</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Téléphone</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Adresse</label>
                    <input
                      type="text"
                      value={formAddress}
                      onChange={(e) => setFormAddress(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Ville</label>
                    <input
                      type="text"
                      value={formCity}
                      onChange={(e) => setFormCity(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Statut Client</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-cyan-500 text-sm cursor-pointer"
                  >
                    <option value="active">Actif</option>
                    <option value="inactive">Inactif</option>
                  </select>
                </div>

                <div className="pt-6 border-t border-slate-800 flex gap-3">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="flex-1 py-3 px-4 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-900/60 font-semibold text-sm transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm transition shadow-lg shadow-cyan-500/20"
                  >
                    Enregistrer
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Activity Report Modal */}
      {isActivityOpen && activeClientActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col justify-between max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/60">
              <div>
                <h2 className="text-xl font-bold text-slate-100 font-title">
                  Fiche d'Activité : {activeClientActivity.client.name}
                </h2>
                <p className="text-xs text-slate-400 mt-1">ICE: {activeClientActivity.client.ice || 'N/A'}</p>
              </div>
              <button 
                onClick={() => setIsActivityOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-300">
              
              {/* Period selection & Actions */}
              <div className="flex justify-between items-center gap-4 p-4 bg-slate-950/40 border border-slate-900 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Filtrer Période :</span>
                  <select
                    value={activityPeriod}
                    onChange={(e) => handlePeriodChange(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Toutes les factures</option>
                    <option value="3months">3 Derniers Mois</option>
                    <option value="1year">Dernière Année</option>
                  </select>
                </div>
                <button
                  onClick={handleDownloadClientExcel}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 text-xs font-semibold transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Exporter Excel</span>
                </button>
              </div>

              {/* Financial stats summary */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-900/60 border border-slate-850 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Total CA (TTC)</span>
                  <h4 className="text-lg font-bold text-slate-200 mt-1 font-title">
                    {parseFloat(activeClientActivity.summary.totalCaTTC).toLocaleString('fr-MA')} MAD
                  </h4>
                </div>
                <div className="p-4 bg-slate-900/60 border border-slate-850 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Total Factures</span>
                  <h4 className="text-lg font-bold text-slate-200 mt-1 font-title">
                    {activeClientActivity.summary.totalInvoices}
                  </h4>
                </div>
                <div className="p-4 bg-slate-900/60 border border-slate-850 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Factures Payées</span>
                  <h4 className="text-lg font-bold text-emerald-400 mt-1 font-title">
                    {activeClientActivity.summary.paidCount}
                  </h4>
                </div>
                <div className="p-4 bg-slate-900/60 border border-slate-850 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400">En attente / Retard</span>
                  <h4 className="text-lg font-bold text-rose-400 mt-1 font-title">
                    {activeClientActivity.summary.pendingCount} / {activeClientActivity.summary.overdueCount}
                  </h4>
                </div>
              </div>

              {/* Invoices list history */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-200 font-title uppercase tracking-wider">Historique de Facturation</h3>
                <div className="border border-slate-850 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-900/60 border-b border-slate-800">
                        <th className="px-4 py-2 text-slate-400 font-semibold">N° Facture</th>
                        <th className="px-4 py-2 text-slate-400 font-semibold">Date</th>
                        <th className="px-4 py-2 text-slate-400 font-semibold text-right">Montant TTC</th>
                        <th className="px-4 py-2 text-slate-400 font-semibold text-center">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {activeClientActivity.invoices.map((inv: any) => (
                        <tr key={inv.id} className="hover:bg-slate-900/30">
                          <td className="px-4 py-2.5 font-semibold text-slate-300">{inv.number}</td>
                          <td className="px-4 py-2.5 text-slate-400">
                            {new Date(inv.date).toLocaleDateString('fr-MA', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-slate-300">
                            {parseFloat(inv.total_ttc).toLocaleString('fr-MA')} MAD
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                              inv.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400' :
                              inv.status === 'pending' ? 'bg-amber-500/10 text-amber-400' :
                              'bg-rose-500/10 text-rose-400'
                            }`}>
                              {inv.status === 'paid' ? 'Payée' : inv.status === 'pending' ? 'En attente' : 'En retard'}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {activeClientActivity.invoices.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-slate-500">Aucune facture enregistrée pour cette période.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
