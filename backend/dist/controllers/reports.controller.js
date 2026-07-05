"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSummary = getSummary;
exports.getByStatus = getByStatus;
exports.getByMonth = getByMonth;
exports.getByCategory = getByCategory;
exports.getTopServices = getTopServices;
exports.getTopClients = getTopClients;
exports.exportCSV = exportCSV;
exports.getFullReportData = getFullReportData;
const db_1 = require("../db");
async function getSummary(req, res) {
    try {
        const revenueRes = await db_1.pool.query('SELECT SUM(total_ttc) as total, AVG(total_ttc) as average, COUNT(*) as count FROM invoices');
        const paidRes = await db_1.pool.query("SELECT COUNT(*) FROM invoices WHERE status = 'paid'");
        const clientsRes = await db_1.pool.query("SELECT COUNT(*) FROM clients WHERE status = 'active'");
        const servicesRes = await db_1.pool.query("SELECT COUNT(*) FROM services WHERE status = 'active'");
        const summary = {
            totalCaTTC: parseFloat(revenueRes.rows[0].total || '0'),
            averageInvoice: parseFloat(revenueRes.rows[0].average || '0'),
            totalInvoices: parseInt(revenueRes.rows[0].count || '0'),
            paidInvoices: parseInt(paidRes.rows[0].count || '0'),
            activeClients: parseInt(clientsRes.rows[0].count || '0'),
            activeServices: parseInt(servicesRes.rows[0].count || '0')
        };
        return res.json(summary);
    }
    catch (err) {
        console.error('Error fetching summary report:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getByStatus(req, res) {
    try {
        const resData = await db_1.pool.query('SELECT status, SUM(total_ttc) as revenue, COUNT(*) as count FROM invoices GROUP BY status');
        return res.json(resData.rows.map(row => ({
            status: row.status,
            revenue: parseFloat(row.revenue || '0'),
            count: parseInt(row.count)
        })));
    }
    catch (err) {
        console.error('Error fetching status report:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getByMonth(req, res) {
    try {
        // Group invoices by month
        const resData = await db_1.pool.query(`SELECT TO_CHAR(date, 'YYYY-MM') as month, SUM(total_ttc) as revenue, COUNT(*) as count 
       FROM invoices 
       GROUP BY month 
       ORDER BY month ASC`);
        return res.json(resData.rows.map(row => ({
            month: row.month,
            revenue: parseFloat(row.revenue || '0'),
            count: parseInt(row.count)
        })));
    }
    catch (err) {
        console.error('Error fetching monthly report:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getByCategory(req, res) {
    try {
        const resData = await db_1.pool.query(`SELECT COALESCE(s.category, 'Transit') as category, SUM(ii.total) as revenue 
       FROM invoice_items ii 
       LEFT JOIN services s ON ii.service = s.name 
       GROUP BY category`);
        return res.json(resData.rows.map(row => ({
            category: row.category,
            revenue: parseFloat(row.revenue || '0')
        })));
    }
    catch (err) {
        console.error('Error fetching category report:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getTopServices(req, res) {
    try {
        const resData = await db_1.pool.query(`SELECT service as name, SUM(quantity) as count, SUM(total) as revenue 
       FROM invoice_items 
       GROUP BY service 
       ORDER BY count DESC 
       LIMIT 5`);
        return res.json(resData.rows.map(row => ({
            name: row.name,
            count: parseInt(row.count),
            revenue: parseFloat(row.revenue || '0')
        })));
    }
    catch (err) {
        console.error('Error fetching top services:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getTopClients(req, res) {
    try {
        const resData = await db_1.pool.query(`SELECT client_name as name, COUNT(*) as count, SUM(total_ttc) as revenue 
       FROM invoices 
       GROUP BY client_name 
       ORDER BY revenue DESC 
       LIMIT 5`);
        return res.json(resData.rows.map(row => ({
            name: row.name,
            count: parseInt(row.count),
            revenue: parseFloat(row.revenue || '0')
        })));
    }
    catch (err) {
        console.error('Error fetching top clients:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function exportCSV(req, res) {
    try {
        // ── Gather all data ──────────────────────────────────────────────
        const summaryRes = await db_1.pool.query(`
      SELECT 
        COALESCE(SUM(total_ttc), 0) as total_ttc,
        COALESCE(SUM(amount), 0)    as total_ht,
        COALESCE(AVG(total_ttc), 0) as avg_ttc,
        COUNT(*)                     as total_count
      FROM invoices
    `);
        const s = summaryRes.rows[0];
        const statusRes = await db_1.pool.query(`
      SELECT status, COUNT(*) as count, COALESCE(SUM(total_ttc), 0) as revenue 
      FROM invoices GROUP BY status
    `);
        const invoicesRes = await db_1.pool.query(`
      SELECT i.*, 
             COALESCE(r.dum, '')    as ref_dum, 
             COALESCE(r.rtc, '')    as ref_rtc, 
             COALESCE(r.bl, '')     as ref_bl, 
             COALESCE(r.poids, '') as ref_poids, 
             COALESCE(r.bureau, '') as ref_bureau 
      FROM invoices i 
      LEFT JOIN invoice_references r ON i.id = r.invoice_id 
      ORDER BY i.date DESC, i.id DESC
    `);
        const invoices = invoicesRes.rows;
        const esc = (val) => String(val ?? '').replace(/;/g, ',').replace(/\n/g, ' ');
        const num = (val) => parseFloat(val || '0').toFixed(2);
        const now = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const statusLabel = {
            paid: 'Payee',
            pending: 'En attente',
            overdue: 'En retard'
        };
        // ── Build CSV ────────────────────────────────────────────────────
        let csv = '\uFEFF'; // BOM for Excel
        // ▸ Section 1: Header
        csv += `RAPPORT FINANCIER GLOBAL\n`;
        csv += `EXCEL CLEARANCE EXPRESS\n`;
        csv += `Date de generation;${now}\n`;
        csv += `\n`;
        // ▸ Section 2: KPI Summary
        csv += `=== RESUME FINANCIER ===\n`;
        csv += `Indicateur;Valeur\n`;
        csv += `Chiffre d'Affaires TTC;${num(s.total_ttc)} MAD\n`;
        csv += `Total Hors Taxe;${num(s.total_ht)} MAD\n`;
        csv += `Moyenne par Facture;${num(s.avg_ttc)} MAD\n`;
        csv += `Nombre de Factures;${s.total_count}\n`;
        csv += `\n`;
        // ▸ Section 3: Status Breakdown
        csv += `=== REPARTITION PAR STATUT ===\n`;
        csv += `Statut;Nombre;Montant TTC (MAD)\n`;
        statusRes.rows.forEach(row => {
            csv += `${statusLabel[row.status] || row.status};${row.count};${num(row.revenue)}\n`;
        });
        csv += `\n`;
        // ▸ Section 4: Detailed Invoice Table
        csv += `=== DETAIL DES FACTURES ===\n`;
        csv += [
            'N° Facture',
            'Date',
            'Client',
            'ICE',
            'Montant HT',
            'Taxe Regionale (RG)',
            'TVA 20%',
            'TVA 10%',
            'Total TTC',
            'Statut',
            'DUM',
            'Conteneurs',
            'BL',
            'Poids',
            'Bureau Douane',
            'Emis par'
        ].join(';') + '\n';
        let sumHT = 0, sumRG = 0, sumTVA20 = 0, sumTVA10 = 0, sumTTC = 0;
        invoices.forEach(inv => {
            const invDate = inv.date ? new Date(inv.date).toLocaleDateString('fr-FR') : '';
            const ht = parseFloat(inv.amount || '0');
            const rg = parseFloat(inv.tax_regional || '0');
            const tva20 = parseFloat(inv.tva || '0');
            const tva10 = parseFloat(inv.tva_10 || '0');
            const ttc = parseFloat(inv.total_ttc || '0');
            sumHT += ht;
            sumRG += rg;
            sumTVA20 += tva20;
            sumTVA10 += tva10;
            sumTTC += ttc;
            csv += [
                esc(inv.number),
                invDate,
                esc(inv.client_name),
                esc(inv.client_ice),
                num(ht),
                num(rg),
                num(tva20),
                num(tva10),
                num(ttc),
                statusLabel[inv.status] || inv.status,
                esc(inv.ref_dum),
                esc(inv.ref_rtc),
                esc(inv.ref_bl),
                esc(inv.ref_poids),
                esc(inv.ref_bureau),
                esc(inv.created_by_name || 'System')
            ].join(';') + '\n';
        });
        // ▸ Totals row
        csv += [
            'TOTAUX',
            '',
            '',
            '',
            num(sumHT),
            num(sumRG),
            num(sumTVA20),
            num(sumTVA10),
            num(sumTTC),
            '',
            '',
            '',
            '',
            '',
            '',
            ''
        ].join(';') + '\n';
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="rapport_financier_global.csv"');
        return res.send(csv);
    }
    catch (err) {
        console.error('Error exporting global CSV report:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getFullReportData(req, res) {
    try {
        // 1. Invoices with references
        const invoicesRes = await db_1.pool.query(`
      SELECT i.*, 
             COALESCE(r.dum, '')    as ref_dum, 
             COALESCE(r.rtc, '')    as ref_rtc, 
             COALESCE(r.bl, '')     as ref_bl, 
             COALESCE(r.poids, '') as ref_poids, 
             COALESCE(r.bureau, '') as ref_bureau 
      FROM invoices i 
      LEFT JOIN invoice_references r ON i.id = r.invoice_id 
      ORDER BY i.date DESC, i.id DESC
    `);
        // 2. Invoice Items
        const invoiceItemsRes = await db_1.pool.query(`
      SELECT ii.*, i.number as invoice_number, i.client_name, i.date as invoice_date
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      ORDER BY i.date DESC, ii.id DESC
    `);
        // 3. Services Catalog
        const servicesRes = await db_1.pool.query(`
      SELECT * FROM services ORDER BY category ASC, name ASC
    `);
        return res.json({
            invoices: invoicesRes.rows,
            invoiceItems: invoiceItemsRes.rows,
            services: servicesRes.rows
        });
    }
    catch (err) {
        console.error('Error fetching full report data:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
