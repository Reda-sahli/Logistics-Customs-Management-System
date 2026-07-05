import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Save, AlertCircle, ArrowLeft, User, Phone, MapPin, Mail, Hash } from 'lucide-react';
import { useApp, api } from '../context/AppContext';
import type { Client, Service, InvoiceItem } from '../types';

export default function InvoiceFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const { addInvoice, updateInvoice, settings } = useApp();

  // Master lists
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [servicesList, setServicesList] = useState<Service[]>([]);

  // Form states
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClientId, setSelectedClientId] = useState<number | ''>('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientIce, setClientIce] = useState('');
  const [portOrAirport, setPortOrAirport] = useState<'Port' | 'Aéroport'>('Port');
  const [rgPct, setRgPct] = useState('3.0');
  const [tvaPct, setTvaPct] = useState('20.0');
  const [status, setStatus] = useState<'paid' | 'pending' | 'overdue'>('pending');

  // Items and references
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [references, setReferences] = useState({
    dum: '',
    rtc: '',
    poids: '',
    bl: '',
    bureau: ''
  });

  // Service builder input (no quantity — always 1)
  const [selectedServiceId, setSelectedServiceId] = useState<number | ''>('');
  const [itemPrice, setItemPrice] = useState('');

  // Info alerts
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch clients and services on mount
  useEffect(() => {
    async function loadFormDependencies() {
      try {
        const requests: Promise<any>[] = [
          api.get('/clients?limit=100'),
          api.get('/services?limit=100')
        ];

        // Also fetch next invoice number for create mode
        if (!isEditMode) {
          requests.push(api.get('/invoices/next-number'));
        }

        const results = await Promise.all(requests);
        setClientsList(results[0].data.clients || []);
        setServicesList(results[1].data.services || []);

        if (!isEditMode && results[2]) {
          setInvoiceNumber(results[2].data.number || '');
        }

        if (isEditMode) {
          setLoading(true);
          const invRes = await api.get(`/invoices/${id}`);
          const { invoice, items: invItems, references: invRefs } = invRes.data;

          setInvoiceNumber(invoice.number || '');
          setDate(invoice.date ? invoice.date.split('T')[0] : '');
          setSelectedClientId(invoice.client_id || '');
          setClientName(invoice.client_name);
          setClientIce(invoice.client_ice || '');
          setPortOrAirport(invoice.port_or_airport || 'Port');
          setRgPct(String(invoice.rg_percentage));
          setTvaPct(String(invoice.tva_percentage));
          setStatus(invoice.status);
          setItems(invItems);
          setReferences(invRefs || { dum: '', rtc: '', poids: '', bl: '', bureau: '' });

          if (invoice.client_id) {
            setSelectedClientId(invoice.client_id);
          }

          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        setError('Erreur lors du chargement des informations.');
        setLoading(false);
      }
    }

    loadFormDependencies();
  }, [id, isEditMode]);

  // Resolve selected client object after clientsList loads (edit mode)
  useEffect(() => {
    if (selectedClientId && clientsList.length > 0) {
      const found = clientsList.find(c => c.id === Number(selectedClientId));
      setSelectedClient(found || null);
    }
  }, [selectedClientId, clientsList]);

  // Apply settings (tax rates) when they become available — only for new invoice mode
  useEffect(() => {
    if (settings && !isEditMode) {
      setRgPct(String(settings.rg_percentage));
      setTvaPct(String(settings.tva_percentage));
    }
  }, [settings, isEditMode]);

  // Handle client selection
  const handleClientChange = (clientId: number) => {
    if (!clientId) {
      setSelectedClientId('');
      setSelectedClient(null);
      setClientName('');
      setClientIce('');
      return;
    }
    setSelectedClientId(clientId);
    const client = clientsList.find(c => c.id === clientId);
    if (client) {
      setSelectedClient(client);
      setClientName(client.name);
      setClientIce(client.ice || '');
    }
  };

  // Insert item into table — quantity is always 1
  const handleAddItem = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!selectedServiceId) return;

    const service = servicesList.find(s => s.id === selectedServiceId);
    if (!service) return;

    const price = parseFloat(itemPrice);
    if (isNaN(price) || price < 0) {
      alert('Veuillez entrer un prix valide.');
      return;
    }

    const newItem: InvoiceItem = {
      service: service.name,
      quantity: 1,
      price: price,
      taxable: service.taxable,
      tva_10: service.tva_10,
      rg: service.rg,
      total: price
    };

    setItems([...items, newItem]);

    // Reset inputs
    setSelectedServiceId('');
    setItemPrice('');
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  // Live calculation totals
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const rgBase = items.filter(item => item.rg).reduce((sum, item) => sum + item.total, 0);
  const taxRegional = rgBase * (parseFloat(rgPct) / 100 || 0);

  const tva20Base = items.filter(item => item.taxable && !item.tva_10).reduce((sum, item) => sum + item.total, 0);
  const tva10Base = items.filter(item => item.tva_10).reduce((sum, item) => sum + item.total, 0);

  const tva20 = tva20Base * (parseFloat(tvaPct) / 100 || 0);
  const tva10 = tva10Base * 0.10;
  const totalTTC = subtotal + taxRegional + tva20 + tva10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!clientName) {
      setError('Veuillez sélectionner un client.');
      return;
    }

    if (items.length === 0) {
      setError('Veuillez ajouter au moins une ligne de service à la facture.');
      return;
    }

    setLoading(true);

    const payload: any = {
      date,
      client_id: selectedClientId || null,
      client_name: clientName,
      client_ice: clientIce,
      status,
      port_or_airport: portOrAirport,
      rg_percentage: parseFloat(rgPct),
      tva_percentage: parseFloat(tvaPct),
      items,
      references
    };

    // Pass custom number if provided
    if (invoiceNumber.trim()) {
      payload.number = invoiceNumber.trim();
    }

    try {
      if (isEditMode) {
        await updateInvoice(Number(id), payload);
        navigate(`/invoices/${id}?print=true`);
      } else {
        const res = await addInvoice(payload);
        navigate(`/invoices/${res.invoice.id}?print=true`);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Erreur lors de la sauvegarde de la facture.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEditMode) {
    return <div className="text-center text-slate-500 py-12">Chargement du formulaire...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top action header */}
      <div className="flex justify-between items-center">
        <button
          onClick={() => navigate('/invoices')}
          className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Annuler et retourner</span>
        </button>
        <h1 className="text-2xl font-bold text-slate-100 font-title tracking-wide">
          {isEditMode ? 'Modifier la Facture' : 'Nouvelle Facture'}
        </h1>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Form container grid */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column - Invoice header metadata & items */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card 1: Billing info */}
          <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-200 font-title">Informations de Facturation</h3>
            
            {/* Row 1: Client selector + Invoice number */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Sélection Client
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleClientChange(Number(e.target.value))}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 transition text-sm cursor-pointer"
                >
                  <option value="">-- Choisir un client --</option>
                  {clientsList.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Hash className="w-3 h-3" />
                  Numéro de Facture
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition text-sm font-mono"
                />
              </div>
            </div>

            {/* Client info card — shown when a client is selected */}
            {selectedClient && (
              <div className="p-4 bg-slate-900/60 border border-cyan-500/20 rounded-xl space-y-2 animate-in fade-in duration-200">
                <p className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest mb-3">Informations Client</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-semibold">{selectedClient.name}</span>
                  </div>
                  {selectedClient.ice && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Hash className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>ICE: {selectedClient.ice}</span>
                    </div>
                  )}
                  {selectedClient.phone && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{selectedClient.phone}</span>
                    </div>
                  )}
                  {selectedClient.email && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{selectedClient.email}</span>
                    </div>
                  )}
                  {(selectedClient.address || selectedClient.city) && (
                    <div className="flex items-center gap-2 text-slate-400 sm:col-span-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{[selectedClient.address, selectedClient.city].filter(Boolean).join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* Row 2: Date d'émission */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Date d'émission
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 transition text-sm"
                  required
                />
              </div>
            </div>
          </div>

          {/* Card 2: Items Builder & Table */}
          <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-6">
            <h3 className="text-base font-bold text-slate-200 font-title">Lignes de Prestations</h3>

       {/* Service insert row builder — no quantity */}
<div className="p-4 bg-slate-900/30 border border-slate-850 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
  <div className="md:col-span-2">
    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
      Ajouter Service / Prestation
    </label>
    <select
      value={selectedServiceId}
      onChange={(e) => setSelectedServiceId(Number(e.target.value))}
      className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition text-xs"
    >
      <option value="">-- Rechercher une prestation --</option>
      {servicesList.filter(s => s.status === 'active').map(s => (
        <option key={s.id} value={s.id}>{s.name}</option>
      ))}
    </select>
  </div>

  <div className="flex gap-2 items-end">
    <div className="flex-1">
      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
        Prix (MAD)
      </label>
      <input
        type="number"
        min="0"
        step="0.01"
        placeholder="0.00"
        value={itemPrice}
        onChange={(e) => setItemPrice(e.target.value)}
        className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition text-xs"
      />
    </div>
    <button
      type="button"
      onClick={handleAddItem}
      className="py-2.5 px-3 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 font-bold transition flex items-center justify-center cursor-pointer"
    >
      <Plus className="w-4 h-4" />
    </button>
  </div>
</div>

{/* Table of items */}
<div className="border border-slate-800 rounded-xl overflow-hidden mt-6">
  <table className="w-full text-left text-xs border-collapse">
    <thead>
      <tr className="bg-slate-900/40 border-b border-slate-800">
        <th className="px-4 py-3 font-semibold text-slate-400 uppercase tracking-wider text-left" style={{ width: '35%' }}>
          DÉSIGNATION
        </th>
        <th className="px-4 py-3 font-semibold text-slate-400 uppercase tracking-wider text-right" style={{ width: '20%' }}>
          NON TAXABLES
        </th>
        <th className="px-4 py-3 font-semibold text-slate-400 uppercase tracking-wider text-right" style={{ width: '20%' }}>
          TAXABLES
        </th>
        <th className="px-4 py-3 font-semibold text-slate-400 uppercase tracking-wider text-right" style={{ width: '20%' }}>
          PRIX
        </th>
        <th className="px-4 py-3 text-right" style={{ width: '5%' }}></th>
      </tr>
    </thead>
    <tbody className="divide-y divide-slate-800/80 bg-slate-900/10">
      {items.map((item, idx) => (
        <tr key={idx} className="hover:bg-slate-900/20 transition">
          <td className="px-4 py-3 font-medium text-slate-300">
            {item.service}
            {item.tva_10 && (
              <span className="ml-2 text-[10px] text-violet-400 font-semibold">(TVA 10%)</span>
            )}
            {item.rg && (
              <span className="ml-1 text-[10px] text-amber-400 font-semibold">(RG)</span>
            )}
          </td>
          <td className="px-4 py-3 text-right text-slate-400">
            {(!item.taxable && !item.tva_10) ? (
              <span className="font-semibold text-slate-200">{item.total.toLocaleString('fr-MA')}</span>
            ) : (
              <span className="text-slate-600">—</span>
            )}
          </td>
          <td className="px-4 py-3 text-right text-slate-400">
            {(item.taxable || item.tva_10) ? (
              <span className="font-semibold text-slate-200">{item.total.toLocaleString('fr-MA')}</span>
            ) : (
              <span className="text-slate-600">—</span>
            )}
          </td>
          <td className="px-4 py-3 text-right font-bold text-cyan-400">
            {item.total.toLocaleString('fr-MA')} MAD
          </td>
          <td className="px-4 py-3 text-right">
            <button
              type="button"
              onClick={() => handleRemoveItem(idx)}
              className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </td>
        </tr>
      ))}
      {items.length === 0 && (
        <tr>
          <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
            Aucun service ajouté à la facture.
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>

































          </div>
        </div>

        {/* Right column - References and sums */}
        <div className="space-y-6">
          
          {/* Card 3: Logistics references */}
          <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-200 font-title">Références Douanières</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Déclaration DUM
                </label>
                <input
                  type="text"
                  placeholder="Ex: 002-2026-..."
                  value={references.dum}
                  onChange={(e) => setReferences({ ...references, dum: e.target.value })}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Bill of Lading (BL/AWB)
                </label>
                <input
                  type="text"
                  placeholder="Ex: MSK92..."
                  value={references.bl}
                  onChange={(e) => setReferences({ ...references, bl: e.target.value })}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Conteneurs / TC
                </label>
                <input
                  type="text"
                  placeholder="Ex: 1x40'..."
                  value={references.rtc}
                  onChange={(e) => setReferences({ ...references, rtc: e.target.value })}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Poids Brut
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 5600 KG"
                    value={references.poids}
                    onChange={(e) => setReferences({ ...references, poids: e.target.value })}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Bureau Douane
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: CASABLANCA"
                    value={references.bureau}
                    onChange={(e) => setReferences({ ...references, bureau: e.target.value })}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Port/Aéroport
                  </label>
                  <select
                    value={portOrAirport}
                    onChange={(e) => setPortOrAirport(e.target.value as any)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
                  >
                    <option value="Port">Port</option>
                    <option value="Aéroport">Aéroport</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Statut Facture
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
                  >
                    <option value="pending">En attente</option>
                    <option value="paid">Payée</option>
                    <option value="overdue">En retard</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Taxes customization & Financial review */}
          <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-200 font-title">Surcharge des Taxes</h3>
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Taxe RG (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={rgPct}
                  onChange={(e) => setRgPct(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  TVA Standard (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={tvaPct}
                  onChange={(e) => setTvaPct(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs transition"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2.5 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Sous-total HT :</span>
                <span className="font-semibold text-slate-200">{subtotal.toLocaleString('fr-MA')} MAD</span>
              </div>
              <div className="flex justify-between">
                <span>Taxe Régionale ({rgPct}%) :</span>
                <span className="font-semibold text-slate-200">{taxRegional.toLocaleString('fr-MA')} MAD</span>
              </div>
              {tva20 > 0 && (
                <div className="flex justify-between">
                  <span>TVA Standard ({tvaPct}%) :</span>
                  <span className="font-semibold text-slate-200">{tva20.toLocaleString('fr-MA')} MAD</span>
                </div>
              )}
              {tva10 > 0 && (
                <div className="flex justify-between text-violet-300">
                  <span>TVA Réduite (10%) :</span>
                  <span className="font-semibold">{tva10.toLocaleString('fr-MA')} MAD</span>
                </div>
              )}
              
              <div className="flex justify-between pt-4 border-t border-slate-800 text-sm font-extrabold text-slate-100 bg-slate-950/40 p-2.5 rounded-xl">
                <span>TOTAL GENERAL TTC :</span>
                <span className="text-cyan-400 font-title">{totalTTC.toLocaleString('fr-MA')} MAD</span>
              </div>
            </div>

            {/* Save Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm transition shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 cursor-pointer mt-4"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Sauvegarde...' : 'Enregistrer la facture'}</span>
            </button>
          </div>

        </div>

      </form>
    </div>
  );
}
