import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Trash2, 
  X, 
  Users, 
  ShieldAlert, 
  AlertCircle,
  Edit,
  Save,
  Check
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { User } from '../types';

export default function UsersPage() {
  const { users, addUser, deleteUser, updateUser, patchUserRole, refreshUsers, currentUser } = useApp();

  const [loading, setLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  // Inline edit state per user
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editingRole, setEditingRole] = useState<'admin' | 'user'>('user');
  const [savingUserId, setSavingUserId] = useState<number | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<number | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<'admin' | 'user'>('user');
  const [formPhone, setFormPhone] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formError, setFormError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      await refreshUsers();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openDrawer = () => {
    setFormError('');
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormRole('user');
    setFormPhone('');
    setFormAddress('');
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formName || !formEmail || !formPassword || !formRole) {
      setFormError('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    const payload = {
      name: formName,
      email: formEmail,
      password: formPassword,
      role: formRole,
      phone: formPhone,
      address: formAddress
    };

    try {
      await addUser(payload);
      setIsDrawerOpen(false);
      loadUsers();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Erreur lors de la création du compte.');
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (id === currentUser?.id) {
      alert("Erreur: Vous ne pouvez pas supprimer votre propre compte d'administrateur connecté.");
      return;
    }

    if (window.confirm('Voulez-vous vraiment supprimer définitivement cet utilisateur ?')) {
      try {
        await deleteUser(id);
        loadUsers();
      } catch (err: any) {
        console.error(err);
        alert(err.response?.data?.error || 'Erreur lors de la suppression.');
      }
    }
  };

  const startEditRole = (user: User) => {
    setEditingUserId(user.id);
    setEditingRole(user.role);
  };

  const cancelEditRole = () => {
    setEditingUserId(null);
  };

  const handleSaveRole = async (userId: number) => {
    setSavingUserId(userId);
    try {
      await patchUserRole(userId, editingRole);
      setSaveSuccess(userId);
      setEditingUserId(null);
      loadUsers();
      setTimeout(() => setSaveSuccess(null), 2000);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur lors de la mise à jour du rôle.');
    } finally {
      setSavingUserId(null);
    }
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="p-6 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center gap-3">
        <ShieldAlert className="w-6 h-6" />
        <span>Accès refusé : Cette section est réservée aux administrateurs du système.</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Users</h1>
          <p className="text-slate-400 mt-1 text-sm">Gérez les comptes des agents logistiques et des administrateurs</p>
        </div>
        <button
          onClick={openDrawer}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter Utilisateur</span>
        </button>
      </div>

      {/* Table grid */}
      <div className="glass-panel border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Nom complet</th>
                <th className="px-6 py-4">Adresse Email</th>
                <th className="px-6 py-4">Rôle</th>
                <th className="px-6 py-4">Téléphone</th>
                <th className="px-6 py-4">Date création</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/10 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">Chargement des utilisateurs...</td>
                </tr>
              ) : users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-900/20 transition">
                    <td className="px-6 py-4 font-semibold text-slate-200">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-400 text-xs">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{u.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{u.email}</td>
                    <td className="px-6 py-4">
                      {editingUserId === u.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={editingRole}
                            onChange={(e) => setEditingRole(e.target.value as 'admin' | 'user')}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                          >
                            <option value="user">Agent (User)</option>
                            <option value="admin">Administrateur (Admin)</option>
                          </select>
                          <button
                            onClick={() => handleSaveRole(u.id)}
                            disabled={savingUserId === u.id}
                            title="Enregistrer le rôle"
                            className="p-1 rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 transition disabled:opacity-50"
                          >
                            {savingUserId === u.id ? (
                              <span className="text-[10px] px-1">...</span>
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            onClick={cancelEditRole}
                            title="Annuler"
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          {saveSuccess === u.id ? (
                            <span className="flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <Check className="w-3 h-3" /> Enregistré
                            </span>
                          ) : (
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                              u.role === 'admin' 
                                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' 
                                : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                            }`}>
                              {u.role === 'admin' ? 'Administrateur' : 'Agent'}
                            </span>
                          )}
                          {u.id !== currentUser?.id && (
                            <button
                              onClick={() => startEditRole(u)}
                              title="Modifier le rôle"
                              className="p-1 rounded-lg text-slate-600 hover:text-indigo-400 hover:bg-slate-900 transition"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-400">{u.phone || 'N/A'}</td>
                    <td className="px-6 py-4 text-slate-500">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString('fr-MA') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.id !== currentUser?.id && (
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">Aucun utilisateur trouvé.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Centered Modal for registering a user */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel rounded-2xl border border-slate-800 flex flex-col justify-between overflow-y-auto animate-in zoom-in-95 duration-200">
            <div>
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/40">
                <h3 className="text-lg font-bold text-slate-100 font-title">Enregistrer un utilisateur</h3>
                <button onClick={closeDrawer} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="m-6 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-start gap-3 text-sm">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-400 mb-2">Nom complet *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nom de l'agent"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-2">Adresse Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="email@excelclearance.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-2">Mot de passe provisoire *</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-2">Rôle *</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as any)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:border-cyan-500 text-sm cursor-pointer"
                  >
                    <option value="user">Agent Commercial (User)</option>
                    <option value="admin">Administrateur (Admin)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-2">Téléphone</label>
                  <input
                    type="text"
                    placeholder="Ex: 06 00 00 00 00"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-400 mb-2">Adresse</label>
                  <input
                    type="text"
                    placeholder="Adresse domicile"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 text-sm transition"
                  />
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
                    Créer le compte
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
