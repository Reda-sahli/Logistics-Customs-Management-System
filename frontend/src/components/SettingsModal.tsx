import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { settings, updateSettings, currentUser } = useApp();
  const navigate = useNavigate();
  const [rgPct, setRgPct] = useState('3.0');
  const [tvaPct, setTvaPct] = useState('20.0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (settings) {
      setRgPct(String(settings.rg_percentage));
      setTvaPct(String(settings.tva_percentage));
    }
  }, [settings, isOpen]);

  if (!isOpen || currentUser?.role !== 'admin') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    const rgVal = parseFloat(rgPct);
    const tvaVal = parseFloat(tvaPct);

    if (isNaN(rgVal) || isNaN(tvaVal)) {
      setError('Veuillez entrer des valeurs numériques valides.');
      setLoading(false);
      return;
    }

    try {
      await updateSettings({
        rg_percentage: rgVal,
        tva_percentage: tvaVal,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
      setError('Erreur lors de la mise à jour des paramètres.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass-panel w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-slate-800 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/60">
          <h2 className="text-xl font-bold text-slate-100 font-title">Paramètres Système</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start gap-3 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-center text-sm font-semibold">
              Paramètres enregistrés avec succès !
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Taux de la Taxe Régionale (RG %)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={rgPct}
                onChange={(e) => setRgPct(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition text-sm"
                required
              />
              <p className="text-xs text-slate-500 mt-1.5">Défaut comptable : 3.0%</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Taux de TVA Standard (% tva)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={tvaPct}
                onChange={(e) => setTvaPct(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition text-sm"
                required
              />
              <p className="text-xs text-slate-500 mt-1.5">Défaut standard : 20.0% (Maroc)</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-800 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-900/60 font-semibold text-sm transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Sauvegarde...' : 'Enregistrer'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/users');
              }}
              className="w-full py-3 px-4 rounded-xl border border-cyan-500/20 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 font-semibold text-sm transition text-center flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Gérer les Utilisateurs</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
