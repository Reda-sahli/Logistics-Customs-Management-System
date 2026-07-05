import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Service } from '../types';

export default function ServicesPage() {
  const { deleteService, addService, updateService, currentUser, refreshServices } = useApp();

  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);

  // Form Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editServiceId, setEditServiceId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<'Transit' | 'Maritime' | 'Logistique' | 'Taxes'>('Transit');
  const [formTaxable, setFormTaxable] = useState(true);
  const [formTva10, setFormTva10] = useState(false);
  const [formRg, setFormRg] = useState(false);
  const [formDescription, setFormDescription] = useState('');
  const [formStatus, setFormStatus] = useState<'active' | 'inactive'>('active');
  const [formError, setFormError] = useState('');

  const loadServices = async () => {
    setLoading(true);
    try {
      const data = await refreshServices(search, page, 10);
      setServices(data.services || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.totalItems || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [search, page]);

  // Handle slide-over panel open
  const openDrawer = (service?: Service) => {
    setFormError('');
    if (service) {
      setEditServiceId(service.id);
      setFormName(service.name);
      setFormCategory(service.category);
      setFormTaxable(service.taxable);
      setFormTva10(service.tva_10);
      setFormRg(service.rg);
      setFormDescription(service.description || '');
      setFormStatus(service.status);
    } else {
      setEditServiceId(null);
      setFormName('');
      setFormCategory('Transit');
      setFormTaxable(true);
      setFormTva10(false);
      setFormRg(false);
      setFormDescription('');
      setFormStatus('active');
    }
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formName) {
      setFormError('Le libellé de la prestation est obligatoire.');
      return;
    }

    const payload = {
      name: formName,
      category: formCategory,
      price: 0,
      unit: '',
      taxable: formTaxable,
      tva_10: formTva10,
      rg: formRg,
      description: formDescription || undefined,
      status: formStatus
    };

    try {
      if (editServiceId !== null) {
        await updateService(editServiceId, payload);
      } else {
        await addService(payload);
      }
      setIsDrawerOpen(false);
      loadServices();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Erreur de sauvegarde.');
    }
  };

  const handleDeleteService = async (id: number) => {
    if (window.confirm('Voulez-vous vraiment supprimer cette prestation ?')) {
      try {
        await deleteService(id);
        loadServices();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Catalogue des Services</h1>
          <p className="text-slate-400 mt-1 text-sm">Gérez les tarifs de vos prestations de dédouanement et logistique</p>
        </div>
        <button
          onClick={() => openDrawer()}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Créer un service</span>
        </button>
      </div>

      {/* Filter and search */}
      <div className="p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl flex items-center justify-between">
        <div className="flex-1 relative max-w-md">
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Rechercher par nom de service..."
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
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Libellé Prestation</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Catégorie</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Taxes Applicables</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500 text-sm">Chargement des prestations...</td>
                </tr>
              ) : services.length > 0 ? (
                services.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-900/30 transition">
                    <td className="px-6 py-4 text-sm">
                      <div className="font-semibold text-slate-300">{s.name}</div>
                      {s.description && <div className="text-xs text-slate-500 mt-0.5 max-w-xs truncate">{s.description}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">{s.category}</td>
                    <td className="px-6 py-4 text-xs space-y-1">
                      <div className="flex gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${s.taxable ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'bg-slate-800 text-slate-500 border border-slate-700/50'}`}>
                          TVA 20%
                        </span>
                        {s.tva_10 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20">
                            TVA 10%
                          </span>
                        )}
                        {s.rg && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            Taxe RG (3%)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                        s.status === 'active' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}>
                        {s.status === 'active' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => openDrawer(s)}
                          title="Modifier"
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => handleDeleteService(s.id)}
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
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500 text-sm">Aucun service trouvé.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 bg-slate-900/20 flex justify-between items-center text-sm text-slate-400">
            <span>Affichage de {services.length} sur {totalItems} services</span>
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

      {/* Centered Modal for service create/edit */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-[50%] min-w-[480px] glass-panel rounded-2xl border border-slate-800 flex flex-col justify-between max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div>
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/40">
                <h3 className="text-lg font-bold text-slate-100 font-title">
                  {editServiceId ? 'Modifier la prestation' : 'Créer un nouveau service'}
                </h3>
                <button onClick={closeDrawer} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveService} className="p-6 space-y-4">
                {formError && (
                  <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Libellé de la prestation *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Catégorie</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-cyan-500 text-sm cursor-pointer"
                  >
                    <option value="Transit">Transit</option>
                    <option value="Maritime">Maritime</option>
                    <option value="Logistique">Logistique</option>
                    <option value="Taxes">Taxes</option>
                  </select>
                </div>

                <div className="bg-slate-950/40 p-4 border border-slate-900 rounded-xl space-y-0">
                  <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Paramètres de taxes</span>
                  
                  <div className="grid grid-cols-1 gap-0 divide-y divide-slate-800/60">
                    <label className="flex items-center gap-3 cursor-pointer py-3">
                      <input 
                        type="checkbox" 
                        checked={formTaxable}
                        onChange={(e) => setFormTaxable(e.target.checked)}
                        className="w-4 h-4 rounded accent-cyan-500 shrink-0" 
                      />
                      <div>
                        <span className="text-xs text-slate-200 font-medium">TVA Standard (20%)</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">Soumettre à la TVA au taux normal de 20%</p>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer py-3">
                      <input 
                        type="checkbox" 
                        checked={formTva10}
                        onChange={(e) => setFormTva10(e.target.checked)}
                        className="w-4 h-4 rounded accent-violet-500 shrink-0" 
                      />
                      <div>
                        <span className="text-xs text-slate-200 font-medium">TVA Réduite (10%)</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">Appliquer le taux réduit à 10% — indépendant du taux standard</p>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer py-3">
                      <input 
                        type="checkbox" 
                        checked={formRg}
                        onChange={(e) => setFormRg(e.target.checked)}
                        className="w-4 h-4 rounded accent-amber-500 shrink-0" 
                      />
                      <div>
                        <span className="text-xs text-slate-200 font-medium">Taxe Régionale (RG — 3%)</span>
                        <p className="text-[10px] text-slate-500 mt-0.5">Soumettre à la retenue à la source régionale</p>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description</label>
                  <textarea
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Statut Prestation</label>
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
    </div>
  );
}
