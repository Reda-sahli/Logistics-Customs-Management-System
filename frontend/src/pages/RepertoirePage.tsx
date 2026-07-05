import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  FileText,
  AlertCircle,
  FileCheck2,
  Download
} from 'lucide-react';
import { useApp, api } from '../context/AppContext';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';

// Types
interface ShippingRecord {
  id: number;
  repertoire_number: string;
  dum_number: string;
  regime: string;
  client: string;
  shipper: string;
  supplier: string;
  dossier_number: string;
  devise: string;
  bureau: string;
  poids: number;
  colis_number: string;
  transport_title: string;
  facture_number: string;
  pdf_facture: string;
  pdf_bl: string;
  pdf_lta: string;
  pdf_cmr: string;
  inv_value: number;
  mad_value: number;
  marks: string;
  facture_date: string;
  inv_amount: number;
}

interface Repertoire {
  id: number;
  repertoire: number;
  dum: string;
  region: number;
  client: string;
  shipping: string;
  fournisseur: string;
  devise: string;
  bureau: string;
  poids: number;
  wd_clois: string;
  titre_transport: string;
}

interface SrFormData {
  repertoire_number: string;
  dum_number: string;
  regime: string;
  client: string;
  shipper: string;
  supplier: string;
  dossier_number: string;
  devise: string;
  bureau: string;
  poids: string;
  colis_number: string;
  transport_title: string;
  facture_number: string;
  pdf_facture: string;
  pdf_bl: string;
  pdf_lta: string;
  pdf_cmr: string;
  inv_value: string;
  mad_value: string;
  marks: string;
  facture_date: string;
  inv_amount: string;
}

interface RepFormData {
  repertoire: string;
  dum: string;
  region: string;
  client: string;
  shipping: string;
  fournisseur: string;
  devise: string;
  bureau: string;
  poids: string;
  wd_clois: string;
  titre_transport: string;
}

export default function RepertoirePage() {
  const { currentUser } = useApp();
  const [activeTab, setActiveTab] = useState<'shipping' | 'standard'>('shipping');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Lists states
  const [shippingRecords, setShippingRecords] = useState<ShippingRecord[]>([]);
  const [repertoires, setRepertoires] = useState<Repertoire[]>([]);

  // Drawer states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formError, setFormError] = useState('');

  // Shipping Record form states
  const [srForm, setSrForm] = useState<SrFormData>({
    repertoire_number: '',
    dum_number: '',
    regime: '',
    client: '',
    shipper: '',
    supplier: '',
    dossier_number: '',
    devise: 'MAD',
    bureau: '',
    poids: '',
    colis_number: '',
    transport_title: '',
    facture_number: '',
    pdf_facture: '',
    pdf_bl: '',
    pdf_lta: '',
    pdf_cmr: '',
    inv_value: '',
    mad_value: '',
    marks: '',
    facture_date: '',
    inv_amount: ''
  });

  // Standard Repertoire form states
  const [repForm, setRepForm] = useState<RepFormData>({
    repertoire: '',
    dum: '',
    region: '',
    client: '',
    shipping: '',
    fournisseur: '',
    devise: 'MAD',
    bureau: '',
    poids: '',
    wd_clois: '',
    titre_transport: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'shipping') {
        const res = await api.get(`/shipping-records?search=${encodeURIComponent(search)}&page=${page}&limit=10`);
        setShippingRecords(res.data.shippingRecords || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalItems(res.data.pagination?.totalItems || 0);
      } else {
        const res = await api.get(`/repertoire?search=${encodeURIComponent(search)}&page=${page}&limit=10`);
        setRepertoires(res.data.repertoires || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalItems(res.data.pagination?.totalItems || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, search, page]);

  const handleTabChange = (tab: 'shipping' | 'standard') => {
    setActiveTab(tab);
    setSearch('');
    setPage(1);
  };

  const openDrawer = (record?: ShippingRecord | Repertoire) => {
    setFormError('');
    if (activeTab === 'shipping') {
      if (record) {
        const sr = record as ShippingRecord;
        setEditId(sr.id);
        setSrForm({
          repertoire_number: sr.repertoire_number || '',
          dum_number: sr.dum_number || '',
          regime: sr.regime || '',
          client: sr.client || '',
          shipper: sr.shipper || '',
          supplier: sr.supplier || '',
          dossier_number: sr.dossier_number || '',
          devise: sr.devise || 'MAD',
          bureau: sr.bureau || '',
          poids: String(sr.poids || ''),
          colis_number: sr.colis_number || '',
          transport_title: sr.transport_title || '',
          facture_number: sr.facture_number || '',
          pdf_facture: sr.pdf_facture || '',
          pdf_bl: sr.pdf_bl || '',
          pdf_lta: sr.pdf_lta || '',
          pdf_cmr: sr.pdf_cmr || '',
          inv_value: String(sr.inv_value || ''),
          mad_value: String(sr.mad_value || ''),
          marks: sr.marks || '',
          facture_date: sr.facture_date || '',
          inv_amount: String(sr.inv_amount || '')
        });
      } else {
        setEditId(null);
        setSrForm({
          repertoire_number: '',
          dum_number: '',
          regime: '',
          client: '',
          shipper: '',
          supplier: '',
          dossier_number: '',
          devise: 'MAD',
          bureau: '',
          poids: '',
          colis_number: '',
          transport_title: '',
          facture_number: '',
          pdf_facture: '',
          pdf_bl: '',
          pdf_lta: '',
          pdf_cmr: '',
          inv_value: '',
          mad_value: '',
          marks: '',
          facture_date: '',
          inv_amount: ''
        });
      }
    } else {
      if (record) {
        const rep = record as Repertoire;
        setEditId(rep.id);
        setRepForm({
          repertoire: String(rep.repertoire || ''),
          dum: rep.dum || '',
          region: String(rep.region || ''),
          client: rep.client || '',
          shipping: rep.shipping || '',
          fournisseur: rep.fournisseur || '',
          devise: rep.devise || 'MAD',
          bureau: rep.bureau || '',
          poids: String(rep.poids || ''),
          wd_clois: rep.wd_clois || '',
          titre_transport: rep.titre_transport || ''
        });
      } else {
        setEditId(null);
        setRepForm({
          repertoire: '',
          dum: '',
          region: '',
          client: '',
          shipping: '',
          fournisseur: '',
          devise: 'MAD',
          bureau: '',
          poids: '',
          wd_clois: '',
          titre_transport: ''
        });
      }
    }
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    try {
      if (activeTab === 'shipping') {
        const payload = {
          ...srForm,
          poids: parseFloat(srForm.poids) || 0,
          inv_value: parseFloat(srForm.inv_value) || 0,
          mad_value: parseFloat(srForm.mad_value) || 0,
          inv_amount: parseFloat(srForm.inv_amount) || 0
        };

        if (editId) {
          await api.put(`/shipping-records/${editId}`, payload);
        } else {
          await api.post('/shipping-records', payload);
        }
      } else {
        const payload = {
          ...repForm,
          repertoire: parseInt(repForm.repertoire) || 0,
          region: parseInt(repForm.region) || 0,
          poids: parseFloat(repForm.poids) || 0
        };

        if (editId) {
          await api.put(`/repertoire/${editId}`, payload);
        } else {
          await api.post('/repertoire', payload);
        }
      }

      setIsDrawerOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Erreur lors de la sauvegarde.');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Voulez-vous vraiment supprimer cet enregistrement ?')) {
      try {
        if (activeTab === 'shipping') {
          await api.delete(`/shipping-records/${id}`);
        } else {
          await api.delete(`/repertoire/${id}`);
        }
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // ===== EXPORT CSV PROFESSIONNEL AVEC BORDURES ASCII ET STATISTIQUES =====
  const handleExportProfessionalCSV = async () => {
    try {
      setExporting(true);
      let allData: any[] = [];
      let filename = '';
      let title = '';
      let headers: string[] = [];

      const dateStr = new Date().toISOString().split('T')[0];

      if (activeTab === 'shipping') {
        const res = await api.get(`/shipping-records?search=${encodeURIComponent(search)}&limit=10000`);
        allData = res.data.shippingRecords || [];
        filename = `Registre_Expeditions_${dateStr}.csv`;
        title = 'REGISTRE DES EXPEDITIONS DOUANIÈRES';
        headers = ["#", "N° Répertoire", "N° DUM", "Régime", "Client", "Shipper", "Fournisseur", "Poids (kg)", "Valeur MAD", "Valeur INV", "Titre Transport", "Bureau", "Date"];
      } else {
        const res = await api.get(`/repertoire?search=${encodeURIComponent(search)}&limit=10000`);
        allData = res.data.repertoires || [];
        filename = `Repertoire_Standard_${dateStr}.csv`;
        title = 'RÉPERTOIRE STANDARD DOUANIER';
        headers = ["#", "N° Répertoire", "DUM", "Région", "Client", "Shipping", "Fournisseur", "Poids (kg)", "Devise", "Bureau", "Titre Transport"];
      }

      // Calculs statistiques
      const totalWeight = allData.reduce((sum, r) => sum + (parseFloat(r.poids) || 0), 0);
      const uniqueClients = new Set(allData.map(r => r.client).filter(Boolean)).size;

      let totalMad = 0;
      let totalInv = 0;
      let uniqueRegimesOrShipping = 0;

      if (activeTab === 'shipping') {
        totalMad = allData.reduce((sum, r) => sum + (parseFloat(r.mad_value) || 0), 0);
        totalInv = allData.reduce((sum, r) => sum + (parseFloat(r.inv_value) || 0), 0);
        uniqueRegimesOrShipping = new Set(allData.map(r => r.regime).filter(Boolean)).size;
      } else {
        uniqueRegimesOrShipping = new Set(allData.map(r => r.shipping).filter(Boolean)).size;
      }

      // Préparation des lignes de données
      const tableRows = allData.map((r, idx) => {
        if (activeTab === 'shipping') {
          return [
            (idx + 1).toString(),
            r.repertoire_number || '',
            r.dum_number || '',
            r.regime || '',
            r.client || '',
            r.shipper || '',
            r.supplier || '',
            (parseFloat(r.poids) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            (parseFloat(r.mad_value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            (parseFloat(r.inv_value) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            r.transport_title || '',
            r.bureau || '',
            r.facture_date ? new Date(r.facture_date).toLocaleDateString('fr-FR') : ''
          ];
        } else {
          return [
            (idx + 1).toString(),
            (r.repertoire || '').toString(),
            r.dum || '',
            (r.region || '').toString(),
            r.client || '',
            r.shipping || '',
            r.fournisseur || '',
            (parseFloat(r.poids) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            r.devise || 'MAD',
            r.bureau || '',
            r.titre_transport || ''
          ];
        }
      });

      // Calcul des largeurs optimales de colonne
      const colWidths = headers.map((h, i) => {
        const maxValLen = tableRows.reduce((max, row) => Math.max(max, String(row[i]).length), 0);
        return Math.max(h.length, maxValLen) + 2;
      });

      const makeLine = (left: string, mid: string, right: string, filler: string = '═') => {
        return left + colWidths.map(w => filler.repeat(w)).join(mid) + right;
      };

      const formatRow = (rowCells: string[]) => {
        return '║' + rowCells.map((cell, colIdx) => {
          const width = colWidths[colIdx];
          const isNumeric = activeTab === 'shipping' 
            ? [0, 7, 8, 9].includes(colIdx) 
            : [0, 7].includes(colIdx);
          
          let formatted = '';
          if (isNumeric) {
            formatted = cell.padStart(width - 2) + ' ';
          } else {
            formatted = ' ' + cell.padEnd(width - 2);
          }
          return ' ' + formatted + ' ';
        }).join('║') + '║';
      };

      // Construction de la boîte statistique
      const summaryLines = [
        `Titre                 : ${title}`,
        `Date d'export         : ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`,
        `Exporté par           : ${currentUser?.name || 'Système'}`,
        `Nombre total fiches   : ${allData.length}`,
        `Poids total           : ${totalWeight.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} kg`,
        ...(activeTab === 'shipping' ? [
          `Valeur totale (MAD)   : ${totalMad.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD`,
          `Valeur totale (INV)   : ${totalInv.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}`,
          `Nombre clients uniques: ${uniqueClients}`,
          `Nombre régimes uniques: ${uniqueRegimesOrShipping}`
        ] : [
          `Nombre clients uniques: ${uniqueClients}`,
          `Shipping Lines uniques: ${uniqueRegimesOrShipping}`
        ])
      ];

      const maxSummaryLen = Math.max(...summaryLines.map(l => l.length)) + 4;
      let summaryBox = '╔' + '═'.repeat(maxSummaryLen) + '╗\n';
      summaryBox += '║' + ' STATISTIQUES DU REGISTRE '.padStart((maxSummaryLen + 26) / 2).padEnd(maxSummaryLen) + '║\n';
      summaryBox += '╠' + '═'.repeat(maxSummaryLen) + '╣\n';
      summaryLines.forEach(line => {
        summaryBox += '║  ' + line.padEnd(maxSummaryLen - 4) + '  ║\n';
      });
      summaryBox += '╚' + '═'.repeat(maxSummaryLen) + '╝\n';

      // Construction de la légende
      const legendTitle = "LEGENDE / ABREVIATIONS";
      const legendItems = activeTab === 'shipping' ? [
        "DUM : Déclaration Unique des Marchandises",
        "INV : Valeur Facture en Devise Étrangère",
        "MAD : Valeur en Dirham Marocain",
        "Bureau : Bureau Douanier d'Enregistrement",
        "Date : Date de la Facturation Douanière",
        "Regime : Régime Douanier de dédouanement"
      ] : [
        "DUM : Déclaration Unique des Marchandises",
        "Region : Code de la Région Douanière",
        "Devise : Devise monétaire de transaction",
        "Bureau : Bureau Douanier d'Enregistrement",
        "Titre Transport : Numéro de LTA, BL, ou CMR",
        "Shipping : Compagnie Maritime de transport"
      ];

      const maxLegendLen = Math.max(legendTitle.length, ...legendItems.map(i => i.length)) + 4;
      let legendBox = '╔' + '═'.repeat(maxLegendLen) + '╗\n';
      legendBox += '║' + ` ${legendTitle} `.padStart((maxLegendLen + legendTitle.length + 2) / 2).padEnd(maxLegendLen) + '║\n';
      legendBox += '╠' + '═'.repeat(maxLegendLen) + '╣\n';
      legendItems.forEach(item => {
        legendBox += '║  ' + item.padEnd(maxLegendLen - 4) + '  ║\n';
      });
      legendBox += '╚' + '═'.repeat(maxLegendLen) + '╝\n';

      // Assemblage en lignes
      const lines: string[] = [];
      lines.push(...summaryBox.trim().split('\n'));
      lines.push('');
      lines.push(makeLine('╔', '╦', '╗'));
      lines.push(formatRow(headers));
      lines.push(makeLine('╠', '╬', '╣'));
      tableRows.forEach(row => {
        lines.push(formatRow(row));
      });
      lines.push(makeLine('╚', '╩', '╝'));
      lines.push('');
      lines.push(...legendBox.trim().split('\n'));

      // Encapsulation dans un seul bloc par ligne pour forcer l'affichage dans la colonne A d'Excel
      const csvContent = '\uFEFF' + lines.map(line => `"${line.replace(/"/g, '""')}"`).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, filename);

    } catch (err) {
      console.error('Professional CSV export failed:', err);
      alert('Erreur lors de l\'export CSV professionnel.');
    } finally {
      setExporting(false);
    }
  };

  // ===== EXPORT EXCEL STYLISÉ AVEC EXCELJS =====
  const handleExportStyledExcel = async () => {
    try {
      setExporting(true);
      let allData: any[] = [];
      let filename = '';
      let title = '';
      let headers: string[] = [];

      const dateStr = new Date().toISOString().split('T')[0];

      if (activeTab === 'shipping') {
        const res = await api.get(`/shipping-records?search=${encodeURIComponent(search)}&limit=10000`);
        allData = res.data.shippingRecords || [];
        filename = `Registre_Expeditions_${dateStr}.xlsx`;
        title = 'REGISTRE DES EXPEDITIONS DOUANIÈRES';
        headers = [
          "N° Répertoire", "N° DUM", "Régime", "Client", "Shipper", 
          "Fournisseur", "N° Dossier", "Devise", "Bureau", "Poids (kg)", 
          "N° Colis", "Titre Transport", "N° Facture Douane", "Valeur Devise", 
          "Valeur MAD", "Marques", "Date Facture", "Montant Facture"
        ];
      } else {
        const res = await api.get(`/repertoire?search=${encodeURIComponent(search)}&limit=10000`);
        allData = res.data.repertoires || [];
        filename = `Repertoire_Standard_${dateStr}.xlsx`;
        title = 'RÉPERTOIRE STANDARD DOUANIER';
        headers = [
          "N° Répertoire", "DUM", "Région", "Client", "Shipping", 
          "Fournisseur", "Devise", "Bureau", "Poids (kg)", "WD Clois", 
          "Titre Transport"
        ];
      }

      const workbook = new ExcelJS.Workbook();
      workbook.creator = currentUser?.name || 'Excel Clearance';
      workbook.created = new Date();

      const sheet = workbook.addWorksheet(activeTab === 'shipping' ? 'Expéditions' : 'Standard');
      
      // Fixer la ligne d'en-tête (ligne 5)
      sheet.views = [{ state: 'frozen', ySplit: 5 }];

      // Ligne vide spacer
      sheet.addRow([]);
      
      // Ligne de titre stylisée
      const titleRow = sheet.addRow([title]);
      titleRow.height = 35;
      const endColLetter = String.fromCharCode(65 + headers.length - 1);
      sheet.mergeCells(`A2:${endColLetter}2`);
      const titleCell = titleRow.getCell(1);
      titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };

      // Ligne de métadonnées
      const metaRow = sheet.addRow([
        `Date d'export: ${new Date().toLocaleDateString('fr-FR')} ${new Date().toLocaleTimeString('fr-FR')}`,
        '', '', 
        `Généré par: ${currentUser?.name || 'Système'}`,
        '', '', 
        `Total fiches: ${allData.length} fiches`
      ]);
      metaRow.height = 20;
      sheet.mergeCells('A3:C3');
      sheet.mergeCells('D3:F3');
      sheet.mergeCells(`G3:${endColLetter}3`);
      metaRow.eachCell(cell => {
        cell.font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF64748B' } };
        cell.alignment = { vertical: 'middle' };
      });

      sheet.addRow([]); // Spacer row 4

      // Ligne d'en-têtes de colonnes
      const headerRow = sheet.addRow(headers);
      headerRow.height = 26;
      headerRow.eachCell((cell) => {
        cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF0F172A' } },
          left: { style: 'thin', color: { argb: 'FF94A3B8' } },
          bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
          right: { style: 'thin', color: { argb: 'FF94A3B8' } }
        };
      });

      // Lignes de données
      allData.forEach((record: any, index: number) => {
        let rowData: any[] = [];
        if (activeTab === 'shipping') {
          rowData = [
            record.repertoire_number || '',
            record.dum_number || '',
            record.regime || '',
            record.client || '',
            record.shipper || '',
            record.supplier || '',
            record.dossier_number || '',
            record.devise || 'MAD',
            record.bureau || '',
            parseFloat(record.poids) || 0,
            record.colis_number || '',
            record.transport_title || '',
            record.facture_number || '',
            parseFloat(record.inv_value) || 0,
            parseFloat(record.mad_value) || 0,
            record.marks || '',
            record.facture_date ? new Date(record.facture_date).toLocaleDateString('fr-FR') : '',
            parseFloat(record.inv_amount) || 0
          ];
        } else {
          rowData = [
            record.repertoire || '',
            record.dum || '',
            record.region || '',
            record.client || '',
            record.shipping || '',
            record.fournisseur || '',
            record.devise || 'MAD',
            record.bureau || '',
            parseFloat(record.poids) || 0,
            record.wd_clois || '',
            record.titre_transport || ''
          ];
        }

        const dataRow = sheet.addRow(rowData);
        dataRow.height = 20;
        const isEven = index % 2 === 1;
        const rowBgColor = isEven ? 'FFF8FAFC' : 'FFFFFFFF';

        dataRow.eachCell((cell, colNum) => {
          cell.font = { name: 'Arial', size: 10 };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBgColor } };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };

          cell.alignment = { vertical: 'middle', horizontal: 'left' };

          if (activeTab === 'shipping') {
            if (colNum === 10) {
              cell.numFmt = '#,##0.00 "kg"';
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
            } else if (colNum === 14) {
              cell.numFmt = '#,##0.00';
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
            } else if (colNum === 15) {
              cell.numFmt = '#,##0.00 "MAD"';
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
            } else if (colNum === 18) {
              cell.numFmt = '#,##0.00';
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
            } else if ([1, 2, 3, 7, 8, 9, 11, 12, 13, 17].includes(colNum)) {
              cell.alignment = { horizontal: 'center', vertical: 'middle' };
            }
          } else {
            if (colNum === 9) {
              cell.numFmt = '#,##0.00 "kg"';
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
            } else if ([1, 2, 3, 7, 8, 10, 11].includes(colNum)) {
              cell.alignment = { horizontal: 'center', vertical: 'middle' };
            }
          }

          // Mise en gras/couleur rouge pour les valeurs négatives
          const val = parseFloat(String(cell.value));
          if (!isNaN(val) && val < 0) {
            cell.font = { name: 'Arial', size: 10, color: { argb: 'FFEF4444' } };
          }
        });
      });

      sheet.addRow([]); // Blank spacer line

      // Ligne de statistiques cumulées
      const summaryStartRow = sheet.lastRow!.number + 1;
      
      if (activeTab === 'shipping') {
        const totalPoids = allData.reduce((sum, r) => sum + (parseFloat(r.poids) || 0), 0);
        const totalMad = allData.reduce((sum, r) => sum + (parseFloat(r.mad_value) || 0), 0);
        const totalInv = allData.reduce((sum, r) => sum + (parseFloat(r.inv_value) || 0), 0);
        
        const sumRow = sheet.addRow(['STATISTIQUES DE SYNTHESE (TOTALS)', '', '', '', '', '', '', '', '', totalPoids, '', '', '', totalInv, totalMad]);
        sheet.mergeCells(`A${summaryStartRow}:I${summaryStartRow}`);
        
        sumRow.height = 24;
        sumRow.eachCell((cell, colNum) => {
          cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };
          cell.alignment = { vertical: 'middle' };
          
          if (colNum === 10) {
            cell.numFmt = '#,##0.00 "kg"';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (colNum === 14) {
            cell.numFmt = '#,##0.00';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (colNum === 15) {
            cell.numFmt = '#,##0.00 "MAD"';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (colNum === 1) {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      } else {
        const totalPoids = allData.reduce((sum, r) => sum + (parseFloat(r.poids) || 0), 0);
        const sumRow = sheet.addRow(['STATISTIQUES DE SYNTHESE (TOTALS)', '', '', '', '', '', '', '', totalPoids]);
        sheet.mergeCells(`A${summaryStartRow}:H${summaryStartRow}`);
        
        sumRow.height = 24;
        sumRow.eachCell((cell, colNum) => {
          cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2C3E50' } };
          cell.alignment = { vertical: 'middle' };
          
          if (colNum === 9) {
            cell.numFmt = '#,##0.00 "kg"';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (colNum === 1) {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      }

      sheet.addRow([]); // Blank spacer line

      // Légende explicative
      const legendHeaderRow = sheet.addRow(["Légende des Colonnes & Termes", "Description de l'usage"]);
      legendHeaderRow.getCell(1).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      legendHeaderRow.getCell(2).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      legendHeaderRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF475569' } };
      legendHeaderRow.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF475569' } };
      
      const legendItems = activeTab === 'shipping' ? [
        ["DUM", "Déclaration Unique des Marchandises (document officiel douanier)"],
        ["INV", "Valeur commerciale en Devise facturée par le fournisseur"],
        ["MAD", "Valeur convertie en Dirham Marocain calculée pour la douane"],
        ["Couleur Rouge", "Signale les valeurs financières ou poids négatifs (avoirs ou corrections)"]
      ] : [
        ["DUM", "Déclaration Unique des Marchandises (numéro officiel)"],
        ["Région", "Code numérique du bureau régional de douane"],
        ["WD Clois", "Avis d'alarme de fermeture ou cloisonnement de dossier (Warning/Document Cloison)"],
        ["Couleur Rouge", "Signale les valeurs de poids négatives ou corrections de déclaration"]
      ];

      legendItems.forEach(item => {
        const row = sheet.addRow(item);
        row.getCell(1).font = { name: 'Arial', size: 9, bold: true };
        row.getCell(2).font = { name: 'Arial', size: 9 };
        if (item[0] === "Couleur Rouge") {
          row.getCell(1).font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFEF4444' } };
        }
      });

      // Auto-fit des colonnes (ignorant les lignes hors-tableau)
      sheet.columns.forEach((column) => {
        let maxLen = 10;
        column.eachCell!({ includeEmpty: false }, (cell: any) => {
          if (cell.address.includes(':') || cell.row.number > summaryStartRow) return;
          const valString = cell.value ? String(cell.value) : '';
          if (valString.length > maxLen) {
            maxLen = Math.min(valString.length, 40);
          }
        });
        column.width = maxLen + 4;
      });

      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(new Blob([buffer]), filename);

    } catch (err) {
      console.error('Professional Excel export failed:', err);
      alert('Erreur lors de l\'export Excel stylisé.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-title tracking-wide">Registre Douanier</h1>
          <p className="text-slate-400 mt-1 text-sm">Gérez le répertoire de vos déclarations douanières et logistiques</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleExportProfessionalCSV}
            disabled={exporting}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 disabled:from-slate-700 disabled:to-slate-800 text-white font-semibold text-sm transition shadow-lg shadow-teal-500/20 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Export...' : 'Exporter CSV'}</span>
          </button>
          <button
            onClick={handleExportStyledExcel}
            disabled={exporting}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 disabled:from-slate-700 disabled:to-slate-800 text-white font-semibold text-sm transition shadow-lg shadow-blue-600/20 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>{exporting ? 'Export...' : 'Exporter Excel'}</span>
          </button>
          <button
            onClick={() => openDrawer()}
            disabled={exporting}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-800 text-white font-semibold text-sm transition shadow-lg shadow-cyan-500/20 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>Créer une fiche</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => handleTabChange('shipping')}
          className={`px-6 py-3 text-sm font-semibold border-b-2 transition select-none cursor-pointer ${
            activeTab === 'shipping' 
              ? 'border-cyan-500 text-cyan-400 font-bold' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Registre d'Expéditions
        </button>
        <button
          onClick={() => handleTabChange('standard')}
          className={`px-6 py-3 text-sm font-semibold border-b-2 transition select-none cursor-pointer ${
            activeTab === 'standard' 
              ? 'border-cyan-500 text-cyan-400 font-bold' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Répertoire Standard
        </button>
      </div>

      {/* Filter and search */}
      <div className="p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl flex items-center justify-between">
        <div className="flex-1 relative max-w-md">
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder={activeTab === 'shipping' ? "Rechercher par client, DUM, BL, N° répertoire..." : "Rechercher par client, DUM, shipping line..."}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 text-sm transition"
          />
        </div>
        <div className="text-sm text-slate-400">
          {totalItems} enregistrements
        </div>
      </div>

      {/* Table grid */}
      <div className="glass-panel border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          {activeTab === 'shipping' ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="px-4 py-3">N° Répertoire</th>
                  <th className="px-4 py-3">N° DUM / Régime</th>
                  <th className="px-4 py-3">Client / Fournisseur</th>
                  <th className="px-4 py-3">N° Dossier / Facture</th>
                  <th className="px-4 py-3 text-right">Valeur MAD</th>
                  <th className="px-4 py-3">Titre Transport</th>
                  <th className="px-4 py-3">Poids (kg)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/10 text-slate-300">
                {loading ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">Chargement...</td></tr>
                ) : shippingRecords.length > 0 ? (
                  shippingRecords.map((sr) => (
                    <tr key={sr.id} className="hover:bg-slate-900/20 transition">
                      <td className="px-4 py-3 font-semibold text-slate-200">{sr.repertoire_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-300">{sr.dum_number}</div>
                        <div className="text-[10px] text-slate-500">{sr.regime}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{sr.client}</div>
                        <div className="text-[10px] text-slate-500">Shipper: {sr.shipper}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>Dossier: {sr.dossier_number}</div>
                        <div className="text-[10px] text-slate-500">Facture: {sr.facture_number}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-200">
                        {parseFloat(String(sr.mad_value)).toLocaleString('fr-MA')} MAD
                      </td>
                      <td className="px-4 py-3">{sr.transport_title}</td>
                      <td className="px-4 py-3">{sr.poids} kg</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex gap-1.5 justify-end">
                          <button
                            onClick={() => openDrawer(sr)}
                            className="p-1 rounded bg-slate-800 text-slate-400 hover:text-indigo-400 transition"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          {currentUser?.role === 'admin' && (
                            <button
                              onClick={() => handleDelete(sr.id)}
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-rose-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">Aucun dossier trouvé.</td></tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="px-4 py-3">N° Répertoire</th>
                  <th className="px-4 py-3">DUM / Région</th>
                  <th className="px-4 py-3">Client / Transp.</th>
                  <th className="px-4 py-3">Fournisseur / Devise</th>
                  <th className="px-4 py-3">Bureau / Poids</th>
                  <th className="px-4 py-3">Titre Transport</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/10 text-slate-300">
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Chargement...</td></tr>
                ) : repertoires.length > 0 ? (
                  repertoires.map((rep) => (
                    <tr key={rep.id} className="hover:bg-slate-900/20 transition">
                      <td className="px-4 py-3 font-semibold text-slate-200">{rep.repertoire}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-300">{rep.dum}</div>
                        <div className="text-[10px] text-slate-500">Région: {rep.region}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{rep.client}</div>
                        <div className="text-[10px] text-slate-500">Shipping: {rep.shipping}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{rep.fournisseur}</div>
                        <div className="text-[10px] text-slate-500">{rep.devise}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{rep.bureau}</div>
                        <div className="text-[10px] text-slate-500">{rep.poids} kg</div>
                      </td>
                      <td className="px-4 py-3">{rep.titre_transport}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex gap-1.5 justify-end">
                          <button
                            onClick={() => openDrawer(rep)}
                            className="p-1 rounded bg-slate-800 text-slate-400 hover:text-indigo-400 transition"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          {currentUser?.role === 'admin' && (
                            <button
                              onClick={() => handleDelete(rep.id)}
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-rose-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Aucun dossier trouvé.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 bg-slate-900/20 flex justify-between items-center text-sm text-slate-400">
            <span>Affichage de {activeTab === 'shipping' ? shippingRecords.length : repertoires.length} sur {totalItems} fiches</span>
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

      {/* Centered Modal for creating/editing */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl border border-slate-800 flex flex-col justify-between max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div>
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/40">
                <h3 className="text-lg font-bold text-slate-100 font-title">
                  {editId ? 'Modifier l\'enregistrement' : 'Ajouter un enregistrement'}
                </h3>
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

              <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
                {activeTab === 'shipping' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">N° Répertoire</label>
                        <input
                          type="text"
                          value={srForm.repertoire_number}
                          onChange={(e) => setSrForm({ ...srForm, repertoire_number: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">N° DUM</label>
                        <input
                          type="text"
                          value={srForm.dum_number}
                          onChange={(e) => setSrForm({ ...srForm, dum_number: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Régime</label>
                        <input
                          type="text"
                          value={srForm.regime}
                          onChange={(e) => setSrForm({ ...srForm, regime: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">N° Dossier</label>
                        <input
                          type="text"
                          value={srForm.dossier_number}
                          onChange={(e) => setSrForm({ ...srForm, dossier_number: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-400 mb-1.5">Client *</label>
                      <input
                        type="text"
                        required
                        value={srForm.client}
                        onChange={(e) => setSrForm({ ...srForm, client: e.target.value })}
                        className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Shipper</label>
                        <input
                          type="text"
                          value={srForm.shipper}
                          onChange={(e) => setSrForm({ ...srForm, shipper: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Fournisseur</label>
                        <input
                          type="text"
                          value={srForm.supplier}
                          onChange={(e) => setSrForm({ ...srForm, supplier: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Devise</label>
                        <input
                          type="text"
                          value={srForm.devise}
                          onChange={(e) => setSrForm({ ...srForm, devise: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Bureau</label>
                        <input
                          type="text"
                          value={srForm.bureau}
                          onChange={(e) => setSrForm({ ...srForm, bureau: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Poids (kg)</label>
                        <input
                          type="number"
                          value={srForm.poids}
                          onChange={(e) => setSrForm({ ...srForm, poids: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Colis Number</label>
                        <input
                          type="text"
                          value={srForm.colis_number}
                          onChange={(e) => setSrForm({ ...srForm, colis_number: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Titre Transport (BL/LTA)</label>
                        <input
                          type="text"
                          value={srForm.transport_title}
                          onChange={(e) => setSrForm({ ...srForm, transport_title: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Facture Douane N°</label>
                        <input
                          type="text"
                          value={srForm.facture_number}
                          onChange={(e) => setSrForm({ ...srForm, facture_number: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Valeur MAD</label>
                        <input
                          type="number"
                          value={srForm.mad_value}
                          onChange={(e) => setSrForm({ ...srForm, mad_value: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Répertoire N° *</label>
                        <input
                          type="number"
                          required
                          value={repForm.repertoire}
                          onChange={(e) => setRepForm({ ...repForm, repertoire: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">DUM N°</label>
                        <input
                          type="text"
                          value={repForm.dum}
                          onChange={(e) => setRepForm({ ...repForm, dum: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Région</label>
                        <input
                          type="number"
                          value={repForm.region}
                          onChange={(e) => setRepForm({ ...repForm, region: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Client *</label>
                        <input
                          type="text"
                          required
                          value={repForm.client}
                          onChange={(e) => setRepForm({ ...repForm, client: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Shipping Line</label>
                        <input
                          type="text"
                          value={repForm.shipping}
                          onChange={(e) => setRepForm({ ...repForm, shipping: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Fournisseur</label>
                        <input
                          type="text"
                          value={repForm.fournisseur}
                          onChange={(e) => setRepForm({ ...repForm, fournisseur: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Devise</label>
                        <input
                          type="text"
                          value={repForm.devise}
                          onChange={(e) => setRepForm({ ...repForm, devise: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Bureau</label>
                        <input
                          type="text"
                          value={repForm.bureau}
                          onChange={(e) => setRepForm({ ...repForm, bureau: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Poids (kg)</label>
                        <input
                          type="number"
                          value={repForm.poids}
                          onChange={(e) => setRepForm({ ...repForm, poids: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">WD Clois</label>
                        <input
                          type="text"
                          value={repForm.wd_clois}
                          onChange={(e) => setRepForm({ ...repForm, wd_clois: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-400 mb-1.5">Titre Transport (BL/LTA)</label>
                        <input
                          type="text"
                          value={repForm.titre_transport}
                          onChange={(e) => setRepForm({ ...repForm, titre_transport: e.target.value })}
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>
                  </div>
                )}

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