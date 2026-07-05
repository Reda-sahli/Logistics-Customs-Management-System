import React, { useEffect, useState } from 'react';
import { Download, TrendingUp, DollarSign, Users, Award } from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Legend,
  CartesianGrid
} from 'recharts';
import { api } from '../context/AppContext';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

const STATUS_COLORS: Record<string, string> = {
  paid: '#10b981',
  pending: '#f59e0b',
  overdue: '#ef4444'
};

const CATEGORY_COLORS = ['#38bdf8', '#6366f1', '#a855f7', '#ec4899'];

export default function ReportsPage() {
  const [summary, setSummary] = useState({
    totalCaTTC: 0,
    averageInvoice: 0,
    totalInvoices: 0,
    paidInvoices: 0
  });

  const [statusData, setStatusData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [topServices, setTopServices] = useState<any[]>([]);
  const [topClients, setTopClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReports() {
      try {
        setLoading(true);
        const [sumRes, statusRes, monthRes, catRes, srvRes, cliRes] = await Promise.all([
          api.get('/reports/summary'),
          api.get('/reports/by-status'),
          api.get('/reports/by-month'),
          api.get('/reports/by-category'),
          api.get('/reports/top-services'),
          api.get('/reports/top-clients')
        ]);

        setSummary(sumRes.data);
        setStatusData(statusRes.data.map((row: any) => ({
          name: row.status === 'paid' ? 'Payée' : row.status === 'pending' ? 'En attente' : 'En retard',
          value: row.revenue,
          status: row.status
        })));
        setMonthlyData(monthRes.data);
        setCategoryData(catRes.data.map((row: any) => ({
          name: row.category,
          value: row.revenue
        })));
        setTopServices(srvRes.data);
        setTopClients(cliRes.data);
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    }

    loadReports();
  }, []);

  const handleExportFullReport = async () => {
    try {
      const fullRes = await api.get('/reports/full-data');
      const { invoices = [], invoiceItems = [], services = [] } = fullRes.data;

      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Financial Dashboard';
      workbook.created = new Date();

      // ============ FEUILLE 1: RÉSUMÉ GLOBAL ============
      const sheet1 = workbook.addWorksheet('Résumé Global');

      // Titre
      const titleRow = sheet1.addRow(['RAPPORT FINANCIER GLOBAL']);
      sheet1.mergeCells(`A${titleRow.number}:E${titleRow.number}`);
      titleRow.getCell(1).font = { name: 'Arial', size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow.height = 45;
      titleRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };

      const dateRow = sheet1.addRow([`Exporté le : ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`]);
      sheet1.mergeCells(`A${dateRow.number}:E${dateRow.number}`);
      dateRow.getCell(1).font = { name: 'Arial', size: 10, color: { argb: 'FF64748B' } };
      dateRow.getCell(1).alignment = { horizontal: 'center' };
      dateRow.height = 20;

      sheet1.addRow([]);

      // Indicateurs Clés
      const keyIndicators = sheet1.addRow(['INDICATEURS CLÉS DE PERFORMANCE']);
      sheet1.mergeCells(`A${keyIndicators.number}:E${keyIndicators.number}`);
      keyIndicators.getCell(1).font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF0F172A' } };
      keyIndicators.getCell(1).alignment = { horizontal: 'left' };
      keyIndicators.height = 30;

      const indicatorHeader = sheet1.addRow(['Indicateur', 'Valeur', 'Unité', '', '']);
      indicatorHeader.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      indicatorHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
      indicatorHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      indicatorHeader.height = 28;
      indicatorHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF4F46E5' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF4F46E5' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      const indicatorData = [
        ['Chiffre d\'Affaires Total', summary.totalCaTTC.toLocaleString('fr-MA'), 'MAD'],
        ['Moyenne par Facture', Math.round(summary.averageInvoice).toLocaleString('fr-MA'), 'MAD'],
        ['Total Factures Émises', summary.totalInvoices.toString(), ''],
        ['Factures Encaissées', summary.paidInvoices.toString(), ''],
        ['Taux d\'Encaissement', summary.totalInvoices > 0 ? `${Math.round((summary.paidInvoices / summary.totalInvoices) * 100)}%` : '0%', '']
      ];

      indicatorData.forEach((rowData, index) => {
        const row = sheet1.addRow(rowData);
        row.getCell(1).font = { name: 'Arial', size: 11, bold: true };
        row.getCell(2).font = { name: 'Arial', size: 11 };
        row.getCell(2).alignment = { horizontal: 'center' };
        row.height = 24;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        if (index % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
          });
        }
      });

      sheet1.addRow([]);

      // Évolution Mensuelle
      const monthlyTitle = sheet1.addRow(['ÉVOLUTION MENSUELLE DU CHIFFRE D\'AFFAIRES']);
      sheet1.mergeCells(`A${monthlyTitle.number}:E${monthlyTitle.number}`);
      monthlyTitle.getCell(1).font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF0F172A' } };
      monthlyTitle.getCell(1).alignment = { horizontal: 'left' };
      monthlyTitle.height = 30;

      const monthHeader = sheet1.addRow(['Mois', 'Revenu (MAD)', '', '', '']);
      monthHeader.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      monthHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0EA5E9' } };
      monthHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      monthHeader.height = 28;
      monthHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF0EA5E9' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF0EA5E9' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      monthlyData.forEach((month, index) => {
        const row = sheet1.addRow([month.month, parseFloat(month.revenue).toLocaleString('fr-MA')]);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        row.height = 22;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        if (index % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
        }
        row.getCell(2).font = { bold: true };
      });

      sheet1.getColumn(1).width = 35;
      sheet1.getColumn(2).width = 25;
      sheet1.getColumn(3).width = 15;
      sheet1.getColumn(4).width = 15;
      sheet1.getColumn(5).width = 15;

      // ============ FEUILLE 2: TOP CLIENTS ============
      const sheet2 = workbook.addWorksheet('Top Clients');

      const titleRow2 = sheet2.addRow(['TOP CLIENTS - CLASSEMENT PAR CHIFFRE D\'AFFAIRES']);
      sheet2.mergeCells(`A${titleRow2.number}:D${titleRow2.number}`);
      titleRow2.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow2.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow2.height = 40;
      titleRow2.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };

      sheet2.addRow([]);

      const clientHeader = sheet2.addRow(['Rang', 'Raison Sociale', 'CA TTC (MAD)', 'Nombre Factures']);
      clientHeader.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      clientHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
      clientHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      clientHeader.height = 30;
      clientHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF7C3AED' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF7C3AED' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      topClients.forEach((client, index) => {
        const row = sheet2.addRow([
          index + 1,
          client.name,
          parseFloat(client.revenue).toLocaleString('fr-MA'),
          client.count
        ]);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        row.height = 24;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        if (index === 0) {
          row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
            cell.font = { bold: true };
          });
        } else if (index % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
        }
        row.getCell(3).font = { bold: true };
      });

      // Total
      const totalRow2 = sheet2.addRow([
        '',
        'TOTAL',
        topClients.reduce((sum, c) => sum + parseFloat(c.revenue), 0).toLocaleString('fr-MA'),
        topClients.reduce((sum, c) => sum + parseInt(c.count), 0)
      ]);
      totalRow2.font = { bold: true, size: 11 };
      totalRow2.alignment = { horizontal: 'center', vertical: 'middle' };
      totalRow2.height = 28;
      totalRow2.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      totalRow2.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF64748B' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF64748B' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      sheet2.getColumn(1).width = 10;
      sheet2.getColumn(2).width = 40;
      sheet2.getColumn(3).width = 30;
      sheet2.getColumn(4).width = 25;

      // ============ FEUILLE 3: ANALYSES STATUTS & CATÉGORIES ============
      const sheet3 = workbook.addWorksheet('Analyses Détaillées');

      const titleRow3 = sheet3.addRow(['ANALYSES PAR STATUT ET CATÉGORIE']);
      sheet3.mergeCells(`A${titleRow3.number}:D${titleRow3.number}`);
      titleRow3.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow3.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow3.height = 40;
      titleRow3.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0891B2' } };

      sheet3.addRow([]);

      // Statuts
      const statusTitle = sheet3.addRow(['REVENUS PAR STATUT DE FACTURATION']);
      sheet3.mergeCells(`A${statusTitle.number}:D${statusTitle.number}`);
      statusTitle.getCell(1).font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF0F172A' } };
      statusTitle.height = 28;

      const statusHeader = sheet3.addRow(['Statut', 'Montant (MAD)', 'Pourcentage', '']);
      statusHeader.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      statusHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };
      statusHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      statusHeader.height = 28;
      statusHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF10B981' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF10B981' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      const totalRevenue = statusData.reduce((sum, s) => sum + parseFloat(s.value), 0);
      statusData.forEach((status, index) => {
        const percentage = totalRevenue > 0 ? ((parseFloat(status.value) / totalRevenue) * 100).toFixed(1) : 0;
        const row = sheet3.addRow([status.name, parseFloat(status.value).toLocaleString('fr-MA'), `${percentage}%`]);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        row.height = 24;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        const statusColor = status.status === 'paid' ? 'FF10B981' : 
                           status.status === 'pending' ? 'FFF59E0B' : 'FFEF4444';
        row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusColor } };
        row.getCell(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };
        if (index % 2 === 0) {
          row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });

      sheet3.addRow([]);

      // Catégories
      const catTitle = sheet3.addRow(['REVENUS PAR CATÉGORIE DE SERVICE']);
      sheet3.mergeCells(`A${catTitle.number}:D${catTitle.number}`);
      catTitle.getCell(1).font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF0F172A' } };
      catTitle.height = 28;

      const catHeader = sheet3.addRow(['Catégorie', 'Montant (MAD)', 'Pourcentage', '']);
      catHeader.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      catHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6366F1' } };
      catHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      catHeader.height = 28;
      catHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF6366F1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF6366F1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      const totalCatRevenue = categoryData.reduce((sum, c) => sum + parseFloat(c.value), 0);
      categoryData.forEach((cat, index) => {
        const percentage = totalCatRevenue > 0 ? ((parseFloat(cat.value) / totalCatRevenue) * 100).toFixed(1) : 0;
        const row = sheet3.addRow([cat.name, parseFloat(cat.value).toLocaleString('fr-MA'), `${percentage}%`]);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        row.height = 24;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        const catColor = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
        row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: catColor.replace('#', 'FF') } };
        row.getCell(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };
        if (index % 2 === 0) {
          row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });

      sheet3.getColumn(1).width = 35;
      sheet3.getColumn(2).width = 25;
      sheet3.getColumn(3).width = 20;

      // ============ FEUILLE 4: TOP SERVICES ============
      const sheet4 = workbook.addWorksheet('Top Services');

      const titleRow4 = sheet4.addRow(['PRESTATIONS DE SERVICE PHARES']);
      sheet4.mergeCells(`A${titleRow4.number}:C${titleRow4.number}`);
      titleRow4.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow4.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow4.height = 40;
      titleRow4.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B5CF6' } };

      sheet4.addRow([]);

      const serviceHeader = sheet4.addRow(['Service', 'Nombre de Ventes', 'Part de Marché (%)']);
      serviceHeader.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      serviceHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
      serviceHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      serviceHeader.height = 28;
      serviceHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF7C3AED' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF7C3AED' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      const totalServices = topServices.reduce((sum, s) => sum + parseInt(s.count), 0);
      topServices.forEach((service, index) => {
        const percentage = totalServices > 0 ? ((parseInt(service.count) / totalServices) * 100).toFixed(1) : 0;
        const row = sheet4.addRow([service.name, service.count, `${percentage}%`]);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        row.height = 24;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        if (index % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          });
        }
        if (index === 0) {
          row.getCell(1).font = { bold: true };
          row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        }
      });

      sheet4.getColumn(1).width = 50;
      sheet4.getColumn(2).width = 25;
      sheet4.getColumn(3).width = 25;

      // ============ FEUILLE 5: RAPPORT COMPLET ============
      const sheet5 = workbook.addWorksheet('Rapport Complet');

      const titleRow5 = sheet5.addRow(['RAPPORT COMPLET - TOUTES LES DONNÉES']);
      sheet5.mergeCells(`A${titleRow5.number}:E${titleRow5.number}`);
      titleRow5.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow5.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow5.height = 40;
      titleRow5.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };

      sheet5.addRow([]);

      const allDataHeader = sheet5.addRow(['Type', 'Catégorie', 'Nom', 'Valeur', 'Détails']);
      allDataHeader.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      allDataHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
      allDataHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      allDataHeader.height = 28;
      allDataHeader.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF334155' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF334155' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      // Fonction pour ajouter des données stylisées
      const addStyledDataRow = (type: string, category: string, name: string, value: string, details: string = '') => {
        const row = sheet5.addRow([type, category, name, value, details]);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        row.height = 22;
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
        return row;
      };

      // Ajouter toutes les données
      addStyledDataRow('📊 Résumé', 'CA Total', '', summary.totalCaTTC.toLocaleString('fr-MA') + ' MAD', '');
      addStyledDataRow('📊 Résumé', 'Moyenne/Facture', '', Math.round(summary.averageInvoice).toLocaleString('fr-MA') + ' MAD', '');
      addStyledDataRow('📊 Résumé', 'Factures Émises', '', summary.totalInvoices.toString(), '');
      addStyledDataRow('📊 Résumé', 'Factures Encaissées', '', summary.paidInvoices.toString(), '');
      addStyledDataRow('📊 Résumé', "Taux d'Encaissement", '', summary.totalInvoices > 0 ? `${Math.round((summary.paidInvoices / summary.totalInvoices) * 100)}%` : '0%', '');
      
      sheet5.addRow([]);

      monthlyData.forEach((month) => {
        addStyledDataRow('📈 Mensuel', 'CA Mensuel', month.month, parseFloat(month.revenue).toLocaleString('fr-MA') + ' MAD', '');
      });
      sheet5.addRow([]);

      statusData.forEach((status) => {
        addStyledDataRow('📊 Statut', 'Revenus par Statut', status.name, parseFloat(status.value).toLocaleString('fr-MA') + ' MAD', '');
      });
      sheet5.addRow([]);

      categoryData.forEach((cat) => {
        addStyledDataRow('📂 Catégorie', 'Revenus par Catégorie', cat.name, parseFloat(cat.value).toLocaleString('fr-MA') + ' MAD', '');
      });
      sheet5.addRow([]);

      topClients.forEach((client) => {
        addStyledDataRow('👤 Client', 'Top Clients', client.name, parseFloat(client.revenue).toLocaleString('fr-MA') + ' MAD', `${client.count} factures`);
      });
      sheet5.addRow([]);

      topServices.forEach((service) => {
        addStyledDataRow('🛠️ Service', 'Top Services', service.name, `${service.count} ventes`, '');
      });

      // Appliquer les couleurs alternées
      sheet5.eachRow((row, rowNumber) => {
        if (rowNumber > 2 && rowNumber <= sheet5.rowCount) {
          if (rowNumber % 2 === 0) {
            row.eachCell((cell) => {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
            });
          }
        }
      });

      sheet5.getColumn(1).width = 18;
      sheet5.getColumn(2).width = 25;
      sheet5.getColumn(3).width = 30;
      sheet5.getColumn(4).width = 25;
      sheet5.getColumn(5).width = 25;

      // ============ FEUILLE 6: RAPPORT FACTURES DÉTAILLÉES ============
      const sheet6 = workbook.addWorksheet('Factures Détaillées');

      const titleRow6 = sheet6.addRow(['RÉGISTRE DES FACTURES DÉTAILLÉES']);
      sheet6.mergeCells(`A${titleRow6.number}:Q${titleRow6.number}`);
      titleRow6.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow6.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow6.height = 40;
      titleRow6.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0EA5E9' } };

      sheet6.addRow([]);

      const invHeaders = [
        'N° Facture', 'Date', 'Client', 'ICE Client', 'Montant HT', 'Taxe Régionale (RG)',
        'TVA 20%', 'TVA 10%', 'Total TTC', 'Statut', 'Port/Aéroport', 'DUM', 'Conteneurs (RTC)',
        'BL', 'Poids', 'Bureau Douane', 'Créé par'
      ];
      const invHeaderRow = sheet6.addRow(invHeaders);
      invHeaderRow.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      invHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      invHeaderRow.alignment = { horizontal: 'center', vertical: 'middle' };
      invHeaderRow.height = 28;
      invHeaderRow.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1E293B' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      invoices.forEach((inv: any, idx: number) => {
        const formattedDate = inv.date ? new Date(inv.date).toLocaleDateString('fr-FR') : '';
        const row = sheet6.addRow([
          inv.number,
          formattedDate,
          inv.client_name,
          inv.client_ice || '',
          parseFloat(inv.amount || '0'),
          parseFloat(inv.tax_regional || '0'),
          parseFloat(inv.tva || '0'),
          parseFloat(inv.tva_10 || '0'),
          parseFloat(inv.total_ttc || '0'),
          getStatusLabel(inv.status),
          inv.port_or_airport || 'Port',
          inv.ref_dum || '',
          inv.ref_rtc || '',
          inv.ref_bl || '',
          inv.ref_poids || '',
          inv.ref_bureau || '',
          inv.created_by_name || 'Système'
        ]);

        row.height = 22;
        row.alignment = { vertical: 'middle' };
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(2).alignment = { horizontal: 'center' };
        row.getCell(5).alignment = { horizontal: 'right' };
        row.getCell(6).alignment = { horizontal: 'right' };
        row.getCell(7).alignment = { horizontal: 'right' };
        row.getCell(8).alignment = { horizontal: 'right' };
        row.getCell(9).alignment = { horizontal: 'right' };
        row.getCell(10).alignment = { horizontal: 'center' };
        row.getCell(11).alignment = { horizontal: 'center' };

        row.getCell(5).numFmt = '#,##0.00 "MAD"';
        row.getCell(6).numFmt = '#,##0.00 "MAD"';
        row.getCell(7).numFmt = '#,##0.00 "MAD"';
        row.getCell(8).numFmt = '#,##0.00 "MAD"';
        row.getCell(9).numFmt = '#,##0.00 "MAD"';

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

      sheet6.getColumn(1).width = 16;
      sheet6.getColumn(2).width = 14;
      sheet6.getColumn(3).width = 25;
      sheet6.getColumn(4).width = 16;
      sheet6.getColumn(5).width = 18;
      sheet6.getColumn(6).width = 20;
      sheet6.getColumn(7).width = 16;
      sheet6.getColumn(8).width = 16;
      sheet6.getColumn(9).width = 18;
      sheet6.getColumn(10).width = 14;
      sheet6.getColumn(11).width = 16;
      sheet6.getColumn(12).width = 16;
      sheet6.getColumn(13).width = 18;
      sheet6.getColumn(14).width = 16;
      sheet6.getColumn(15).width = 14;
      sheet6.getColumn(16).width = 18;
      sheet6.getColumn(17).width = 18;

      // ============ FEUILLE 7: RAPPORT PRESTATIONS FACTURÉES ============
      const sheet7 = workbook.addWorksheet('Prestations Facturées');

      const titleRow7 = sheet7.addRow(['RÉGISTRE DES PRESTATIONS FACTURÉES (DÉTAILS DES LIGNES)']);
      sheet7.mergeCells(`A${titleRow7.number}:J${titleRow7.number}`);
      titleRow7.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow7.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow7.height = 40;
      titleRow7.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6366F1' } };

      sheet7.addRow([]);

      const itemHeaders = [
        'N° Facture', 'Client', 'Date Facture', 'Service', 'Quantité',
        'Prix Unitaire', 'Total Ligne', 'Taxable', 'TVA 10%', 'RG'
      ];
      const itemHeaderRow = sheet7.addRow(itemHeaders);
      itemHeaderRow.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      itemHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      itemHeaderRow.alignment = { horizontal: 'center', vertical: 'middle' };
      itemHeaderRow.height = 28;
      itemHeaderRow.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1E293B' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      invoiceItems.forEach((item: any, idx: number) => {
        const formattedDate = item.invoice_date ? new Date(item.invoice_date).toLocaleDateString('fr-FR') : '';
        const row = sheet7.addRow([
          item.invoice_number,
          item.client_name,
          formattedDate,
          item.service,
          parseInt(item.quantity || '0'),
          parseFloat(item.price || '0'),
          parseFloat(item.total || '0'),
          item.taxable ? 'Oui' : 'Non',
          item.tva_10 ? 'Oui' : 'Non',
          item.rg ? 'Oui' : 'Non'
        ]);

        row.height = 22;
        row.alignment = { vertical: 'middle' };
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(3).alignment = { horizontal: 'center' };
        row.getCell(5).alignment = { horizontal: 'center' };
        row.getCell(6).alignment = { horizontal: 'right' };
        row.getCell(7).alignment = { horizontal: 'right' };
        row.getCell(8).alignment = { horizontal: 'center' };
        row.getCell(9).alignment = { horizontal: 'center' };
        row.getCell(10).alignment = { horizontal: 'center' };

        row.getCell(6).numFmt = '#,##0.00 "MAD"';
        row.getCell(7).numFmt = '#,##0.00 "MAD"';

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

      sheet7.getColumn(1).width = 16;
      sheet7.getColumn(2).width = 25;
      sheet7.getColumn(3).width = 14;
      sheet7.getColumn(4).width = 35;
      sheet7.getColumn(5).width = 12;
      sheet7.getColumn(6).width = 16;
      sheet7.getColumn(7).width = 18;
      sheet7.getColumn(8).width = 12;
      sheet7.getColumn(9).width = 12;
      sheet7.getColumn(10).width = 10;

      // ============ FEUILLE 8: CATALOGUE DE SERVICES ============
      const sheet8 = workbook.addWorksheet('Catalogue Services');

      const titleRow8 = sheet8.addRow(['CATALOGUE DES PRESTATIONS DE SERVICE']);
      sheet8.mergeCells(`A${titleRow8.number}:J${titleRow8.number}`);
      titleRow8.getCell(1).font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow8.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow8.height = 40;
      titleRow8.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B5CF6' } };

      sheet8.addRow([]);

      const srvHeaders = [
        'Code Service', 'Nom Service', 'Catégorie', 'Unité', 'Prix de Base',
        'Taxable (TVA 20%)', 'TVA 10%', 'Taxe Régionale (RG)', 'Description', 'Statut'
      ];
      const srvHeaderRow = sheet8.addRow(srvHeaders);
      srvHeaderRow.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      srvHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      srvHeaderRow.alignment = { horizontal: 'center', vertical: 'middle' };
      srvHeaderRow.height = 28;
      srvHeaderRow.eachCell((cell) => {
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF1E293B' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      services.forEach((srv: any, idx: number) => {
        const row = sheet8.addRow([
          srv.code,
          srv.name,
          srv.category,
          srv.unit || '',
          parseFloat(srv.price || '0'),
          srv.taxable ? 'Oui' : 'Non',
          srv.tva_10 ? 'Oui' : 'Non',
          srv.rg ? 'Oui' : 'Non',
          srv.description || '',
          srv.status === 'active' ? 'Actif' : 'Inactif'
        ]);

        row.height = 22;
        row.alignment = { vertical: 'middle' };
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(4).alignment = { horizontal: 'center' };
        row.getCell(5).alignment = { horizontal: 'right' };
        row.getCell(6).alignment = { horizontal: 'center' };
        row.getCell(7).alignment = { horizontal: 'center' };
        row.getCell(8).alignment = { horizontal: 'center' };
        row.getCell(10).alignment = { horizontal: 'center' };

        row.getCell(5).numFmt = '#,##0.00 "MAD"';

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

      sheet8.getColumn(1).width = 16;
      sheet8.getColumn(2).width = 35;
      sheet8.getColumn(3).width = 20;
      sheet8.getColumn(4).width = 12;
      sheet8.getColumn(5).width = 18;
      sheet8.getColumn(6).width = 20;
      sheet8.getColumn(7).width = 12;
      sheet8.getColumn(8).width = 20;
      sheet8.getColumn(9).width = 40;
      sheet8.getColumn(10).width = 12;

      // Générer le fichier
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      saveAs(blob, 'Rapport_Financier_Complet.xlsx');

    } catch (error) {
      console.error('Excel export failed:', error);
      alert('Erreur lors de l\'export Excel. Veuillez réessayer.');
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

  if (loading) {
    return <div className="text-center text-slate-500 py-12">Chargement des rapports analytiques...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header avec un seul bouton */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Analyses & Statistiques</h1>
          <p className="text-slate-400 mt-1 text-sm">Visualisez les indicateurs de rentabilité financière et performances globales</p>
        </div>
        <button
          onClick={handleExportFullReport}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-sm transition-all duration-300 shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 cursor-pointer transform hover:scale-105"
        >
          <Download className="w-5 h-5" />
          <span>Exporter Rapport Complet (Excel)</span>
        </button>
      </div>

      {/* Aggregate Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Chiffre d'Affaires</span>
            <h3 className="text-xl font-bold text-slate-100 font-title">
              {summary.totalCaTTC.toLocaleString('fr-MA')} MAD
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Moyenne / Facture</span>
            <h3 className="text-xl font-bold text-slate-100 font-title">
              {Math.round(summary.averageInvoice).toLocaleString('fr-MA')} MAD
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Factures Émises</span>
            <h3 className="text-xl font-bold text-slate-100 font-title">
              {summary.totalInvoices}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Factures Encaissées</span>
            <h3 className="text-xl font-bold text-slate-100 font-title">
              {summary.paidInvoices}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400">
            <Users className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Graphs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Graph 1: Monthly CA LineChart */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between h-80">
          <div>
            <h3 className="text-base font-bold text-slate-200 font-title mb-4">Évolution du CA Mensuel</h3>
          </div>
          <div className="flex-1 w-full h-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <Line type="monotone" dataKey="revenue" stroke="#38bdf8" strokeWidth={3} dot={{ fill: '#38bdf8', r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">Pas d'activité.</div>
            )}
          </div>
        </div>

        {/* Graph 2: Top Services BarChart */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between h-80">
          <div>
            <h3 className="text-base font-bold text-slate-200 font-title mb-4">Prestations de Service Phares (Volumes Ventes)</h3>
          </div>
          <div className="flex-1 w-full h-full">
            {topServices.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topServices} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <Bar dataKey="count" name="Nombre de fois" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">Aucun service vendu.</div>
            )}
          </div>
        </div>

        {/* Graph 3: Revenue by Status PieChart */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between h-80">
          <div>
            <h3 className="text-base font-bold text-slate-200 font-title mb-4">Revenus par Statut de Facturation</h3>
          </div>
          <div className="flex-1 flex justify-center items-center">
            {statusData.length > 0 ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status] || '#94a3b8'} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${parseFloat(value as any).toLocaleString('fr-MA')} MAD`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 space-y-2 text-xs">
                  {statusData.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 rounded" style={{ backgroundColor: STATUS_COLORS[row.status] || '#94a3b8' }} />
                      <span className="text-slate-400 font-semibold">{row.name} :</span>
                      <span className="text-slate-200 font-bold">{parseFloat(row.value).toLocaleString('fr-MA')} MAD</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-sm">Pas d'activité.</div>
            )}
          </div>
        </div>

        {/* Graph 4: Revenue by Category PieChart */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800/80 flex flex-col justify-between h-80">
          <div>
            <h3 className="text-base font-bold text-slate-200 font-title mb-4">Revenus par Catégorie de Service</h3>
          </div>
          <div className="flex-1 flex justify-center items-center">
            {categoryData.length > 0 ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${parseFloat(value as any).toLocaleString('fr-MA')} MAD`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 space-y-2 text-xs">
                  {categoryData.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 rounded" style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }} />
                      <span className="text-slate-400 font-semibold">{row.name} :</span>
                      <span className="text-slate-200 font-bold">{parseFloat(row.value).toLocaleString('fr-MA')} MAD</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-sm">Pas d'activité.</div>
            )}
          </div>
        </div>

      </div>

      {/* Top 5 Clients list table */}
      <div className="glass-panel rounded-2xl border border-slate-800/80 p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-200 font-title">Classement Top 5 Clients (Volume CA)</h3>
        <div className="border border-slate-850 rounded-xl overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-900/40 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-6 py-3">Raison Sociale</th>
                <th className="px-6 py-3 text-center">Nombre Factures Émises</th>
                <th className="px-6 py-3 text-right">Chiffre d'Affaires TTC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {topClients.map((c, idx) => (
                <tr key={idx} className="hover:bg-slate-900/20 transition">
                  <td className="px-6 py-3 font-semibold text-slate-200">
                    <span className="inline-block w-5 text-cyan-400 font-bold">{idx + 1}.</span>
                    {c.name}
                  </td>
                  <td className="px-6 py-3 text-center">{c.count}</td>
                  <td className="px-6 py-3 text-right font-bold text-slate-100">{parseFloat(c.revenue).toLocaleString('fr-MA')} MAD</td>
                </tr>
              ))}
              {topClients.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-6 text-center text-slate-500">Aucune information disponible.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}