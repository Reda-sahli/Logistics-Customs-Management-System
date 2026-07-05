import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import type { User, Client, Service, Invoice, SystemSettings } from '../types';

// Axios Instance with JWT injector
export const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface AppContextType {
  currentUser: User | null;
  clients: Client[];
  services: Service[];
  invoices: Invoice[];
  users: User[];
  settings: SystemSettings | null;
  loading: boolean;
  authLoading: boolean;
  
  // Auth
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  
  // Refetches
  refreshClients: (search?: string, page?: number, limit?: number) => Promise<{ clients: Client[], pagination: any }>;
  refreshServices: (search?: string, page?: number, limit?: number) => Promise<{ services: Service[], pagination: any }>;
  refreshInvoices: (search?: string, status?: string, page?: number, limit?: number) => Promise<{ invoices: Invoice[], pagination: any }>;
  refreshUsers: () => Promise<void>;
  refreshSettings: () => Promise<void>;

  // Mutators
  addClient: (client: Omit<Client, 'id' | 'code' | 'totalInvoices'>) => Promise<Client>;
  updateClient: (id: number, client: Partial<Client>) => Promise<Client>;
  deleteClient: (id: number) => Promise<void>;

  addService: (service: Omit<Service, 'id' | 'code'>) => Promise<Service>;
  updateService: (id: number, service: Partial<Service>) => Promise<Service>;
  deleteService: (id: number) => Promise<void>;

  addInvoice: (invoice: any) => Promise<any>;
  updateInvoice: (id: number, invoice: any) => Promise<any>;
  patchInvoiceStatus: (id: number, status: string) => Promise<Invoice>;
  deleteInvoice: (id: number) => Promise<void>;

  addUser: (user: any) => Promise<User>;
  updateUser: (id: number, user: any) => Promise<User>;
  patchUserRole: (id: number, role: string) => Promise<User>;
  deleteUser: (id: number) => Promise<void>;

  updateSettings: (settings: SystemSettings) => Promise<SystemSettings>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Verify token on app load
  useEffect(() => {
    async function verifySession() {
      const token = localStorage.getItem('token');
      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/verify');
        if (res.data && res.data.user) {
          setCurrentUser(res.data.user);
          // Fetch initial caching data
          await Promise.all([
            fetchInitialData(),
            refreshSettings()
          ]);
        } else {
          localStorage.removeItem('token');
        }
      } catch (err) {
        console.error('Session verification failed:', err);
        localStorage.removeItem('token');
      } finally {
        setAuthLoading(false);
      }
    }

    verifySession();
  }, []);

  async function fetchInitialData() {
    setLoading(true);
    try {
      const [clientsRes, servicesRes, invoicesRes] = await Promise.all([
        api.get('/clients?limit=100'),
        api.get('/services?limit=100'),
        api.get('/invoices?limit=100')
      ]);
      setClients(clientsRes.data.clients || []);
      setServices(servicesRes.data.services || []);
      setInvoices(invoicesRes.data.invoices || []);
    } catch (err) {
      console.error('Error loading initial data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Auth Operations
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data && res.data.token) {
        localStorage.setItem('token', res.data.token);
        setCurrentUser(res.data.user);
        await fetchInitialData();
        await refreshSettings();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Login error:', err);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setCurrentUser(null);
    setClients([]);
    setServices([]);
    setInvoices([]);
    setUsers([]);
    setSettings(null);
  };

  // List Refetches
  const refreshClients = async (search = '', page = 1, limit = 10) => {
    const res = await api.get(`/clients?search=${encodeURIComponent(search)}&page=${page}&limit=${limit}`);
    setClients(res.data.clients || []);
    return res.data;
  };

  const refreshServices = async (search = '', page = 1, limit = 10) => {
    const res = await api.get(`/services?search=${encodeURIComponent(search)}&page=${page}&limit=${limit}`);
    setServices(res.data.services || []);
    return res.data;
  };

  const refreshInvoices = async (search = '', status = '', page = 1, limit = 10) => {
    const res = await api.get(`/invoices?search=${encodeURIComponent(search)}&status=${status}&page=${page}&limit=${limit}`);
    setInvoices(res.data.invoices || []);
    return res.data;
  };

  const refreshUsers = async () => {
    if (currentUser?.role === 'admin') {
      const res = await api.get('/users');
      setUsers(res.data || []);
    }
  };

  const refreshSettings = async () => {
    const res = await api.get('/settings');
    setSettings(res.data || null);
  };

  // Clients CRUD
  const addClient = async (clientData: any) => {
    const res = await api.post('/clients', clientData);
    setClients(prev => [res.data, ...prev]);
    return res.data;
  };

  const updateClient = async (id: number, clientData: any) => {
    const res = await api.put(`/clients/${id}`, clientData);
    setClients(prev => prev.map(c => c.id === id ? res.data : c));
    return res.data;
  };

  const deleteClient = async (id: number) => {
    await api.delete(`/clients/${id}`);
    setClients(prev => prev.filter(c => c.id !== id));
  };

  // Services CRUD
  const addService = async (serviceData: any) => {
    const res = await api.post('/services', serviceData);
    setServices(prev => [res.data, ...prev]);
    return res.data;
  };

  const updateService = async (id: number, serviceData: any) => {
    const res = await api.put(`/services/${id}`, serviceData);
    setServices(prev => prev.map(s => s.id === id ? res.data : s));
    return res.data;
  };

  const deleteService = async (id: number) => {
    await api.delete(`/services/${id}`);
    setServices(prev => prev.filter(s => s.id !== id));
  };

  // Invoices CRUD
  const addInvoice = async (invoiceData: any) => {
    const res = await api.post('/invoices', invoiceData);
    setInvoices(prev => [res.data.invoice, ...prev]);
    return res.data;
  };

  const updateInvoice = async (id: number, invoiceData: any) => {
    const res = await api.put(`/invoices/${id}`, invoiceData);
    setInvoices(prev => prev.map(i => i.id === id ? res.data.invoice : i));
    return res.data;
  };

  const patchInvoiceStatus = async (id: number, status: string) => {
    const res = await api.patch(`/invoices/${id}/status`, { status });
    setInvoices(prev => prev.map(i => i.id === id ? { ...i, status: res.data.status } : i));
    return res.data;
  };

  const deleteInvoice = async (id: number) => {
    await api.delete(`/invoices/${id}`);
    setInvoices(prev => prev.filter(i => i.id !== id));
  };

  // Users CRUD
  const addUser = async (userData: any) => {
    const res = await api.post('/users', userData);
    setUsers(prev => [...prev, res. data]);
    return res.data;
  };

  const updateUser = async (id: number, userData: any) => {
    const res = await api.put(`/users/${id}`, userData);
    setUsers(prev => prev.map(u => u.id === id ? res.data : u));
    return res.data;
  };

  const deleteUser = async (id: number) => {
    await api.delete(`/users/${id}`);
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  const patchUserRole = async (id: number, role: string) => {
    const res = await api.patch(`/users/${id}/role`, { role });
    setUsers(prev => prev.map(u => u.id === id ? res.data : u));
    return res.data;
  };

  // Settings CRUD
  const updateSettings = async (settingsData: SystemSettings) => {
    const res = await api.put('/settings', settingsData);
    setSettings(res.data);
    return res.data;
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        clients,
        services,
        invoices,
        users,
        settings,
        loading,
        authLoading,
        login,
        logout,
        refreshClients,
        refreshServices,
        refreshInvoices,
        refreshUsers,
        refreshSettings,
        addClient,
        updateClient,
        deleteClient,
        addService,
        updateService,
        deleteService,
        addInvoice,
        updateInvoice,
        patchInvoiceStatus,
        deleteInvoice,
        addUser,
        updateUser,
        patchUserRole,
        deleteUser,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
