"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getShippingRecords = getShippingRecords;
exports.createShippingRecord = createShippingRecord;
exports.updateShippingRecord = updateShippingRecord;
exports.deleteShippingRecord = deleteShippingRecord;
exports.exportShippingRecordsCSV = exportShippingRecordsCSV;
const db_1 = require("../db");
async function getShippingRecords(req, res) {
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const searchPattern = `%${search}%`;
        const countRes = await db_1.pool.query(`SELECT COUNT(*) FROM shipping_records 
       WHERE client ILIKE $1 OR dum_number ILIKE $1 OR shipper ILIKE $1 OR supplier ILIKE $1 OR repertoire_number ILIKE $1 OR dossier_number ILIKE $1 OR transport_title ILIKE $1`, [searchPattern]);
        const totalItems = parseInt(countRes.rows[0].count);
        const dataRes = await db_1.pool.query(`SELECT * FROM shipping_records 
       WHERE client ILIKE $1 OR dum_number ILIKE $1 OR shipper ILIKE $1 OR supplier ILIKE $1 OR repertoire_number ILIKE $1 OR dossier_number ILIKE $1 OR transport_title ILIKE $1 
       ORDER BY id DESC LIMIT $2 OFFSET $3`, [searchPattern, limit, offset]);
        return res.json({
            shippingRecords: dataRes.rows.map(row => ({
                ...row,
                poids: parseFloat(row.poids || '0'),
                inv_value: parseFloat(row.inv_value || '0'),
                mad_value: parseFloat(row.mad_value || '0'),
                inv_amount: parseFloat(row.inv_amount || '0')
            })),
            pagination: {
                page,
                limit,
                totalItems,
                totalPages: Math.ceil(totalItems / limit)
            }
        });
    }
    catch (err) {
        console.error('Error fetching shipping records:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function createShippingRecord(req, res) {
    const { repertoire_number, dum_number, regime, client, shipper, supplier, dossier_number, devise, bureau, poids, colis_number, transport_title, facture_number, pdf_facture, pdf_bl, pdf_lta, pdf_cmr, inv_value, mad_value, marks, facture_date, inv_amount } = req.body;
    try {
        const insertRes = await db_1.pool.query(`INSERT INTO shipping_records (
        repertoire_number, dum_number, regime, client, shipper, supplier, 
        dossier_number, devise, bureau, poids, colis_number, transport_title, 
        facture_number, pdf_facture, pdf_bl, pdf_lta, pdf_cmr, inv_value, 
        mad_value, marks, facture_date, inv_amount
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22) 
      RETURNING *`, [
            repertoire_number || '',
            dum_number || '',
            regime || '',
            client || '',
            shipper || '',
            supplier || '',
            dossier_number || '',
            devise || 'MAD',
            bureau || '',
            poids || 0,
            colis_number || '',
            transport_title || '',
            facture_number || '',
            pdf_facture || null,
            pdf_bl || null,
            pdf_lta || null,
            pdf_cmr || null,
            inv_value || 0,
            mad_value || 0,
            marks || '',
            facture_date || '',
            inv_amount || 0
        ]);
        return res.status(201).json(insertRes.rows[0]);
    }
    catch (err) {
        console.error('Error creating shipping record:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function updateShippingRecord(req, res) {
    const { id } = req.params;
    const { repertoire_number, dum_number, regime, client, shipper, supplier, dossier_number, devise, bureau, poids, colis_number, transport_title, facture_number, pdf_facture, pdf_bl, pdf_lta, pdf_cmr, inv_value, mad_value, marks, facture_date, inv_amount } = req.body;
    try {
        const updateRes = await db_1.pool.query(`UPDATE shipping_records 
       SET repertoire_number = $1, dum_number = $2, regime = $3, client = $4, shipper = $5, supplier = $6, 
           dossier_number = $7, devise = $8, bureau = $9, poids = $10, colis_number = $11, transport_title = $12, 
           facture_number = $13, pdf_facture = $14, pdf_bl = $15, pdf_lta = $16, pdf_cmr = $17, inv_value = $18, 
           mad_value = $19, marks = $20, facture_date = $21, inv_amount = $22 
       WHERE id = $23 
       RETURNING *`, [
            repertoire_number || '',
            dum_number || '',
            regime || '',
            client || '',
            shipper || '',
            supplier || '',
            dossier_number || '',
            devise || 'MAD',
            bureau || '',
            poids || 0,
            colis_number || '',
            transport_title || '',
            facture_number || '',
            pdf_facture || null,
            pdf_bl || null,
            pdf_lta || null,
            pdf_cmr || null,
            inv_value || 0,
            mad_value || 0,
            marks || '',
            facture_date || '',
            inv_amount || 0,
            id
        ]);
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'Shipping record not found' });
        }
        return res.json(updateRes.rows[0]);
    }
    catch (err) {
        console.error('Error updating shipping record:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function deleteShippingRecord(req, res) {
    const { id } = req.params;
    try {
        const deleteRes = await db_1.pool.query('DELETE FROM shipping_records WHERE id = $1 RETURNING *', [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ error: 'Shipping record not found' });
        }
        return res.json({ message: 'Shipping record deleted successfully', shippingRecord: deleteRes.rows[0] });
    }
    catch (err) {
        console.error('Error deleting shipping record:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function exportShippingRecordsCSV(req, res) {
    const search = req.query.search || '';
    try {
        let query = 'SELECT * FROM shipping_records ORDER BY id DESC';
        let params = [];
        if (search) {
            const searchPattern = `%${search}%`;
            query = `SELECT * FROM shipping_records 
               WHERE client ILIKE $1 OR dum_number ILIKE $1 OR shipper ILIKE $1 OR supplier ILIKE $1 OR repertoire_number ILIKE $1 OR dossier_number ILIKE $1 OR transport_title ILIKE $1 
               ORDER BY id DESC`;
            params = [searchPattern];
        }
        const dataRes = await db_1.pool.query(query, params);
        const rows = dataRes.rows;
        const esc = (val) => String(val ?? '').replace(/;/g, ',').replace(/\n/g, ' ');
        const num = (val) => val ? parseFloat(val).toFixed(2) : '';
        let csv = '\uFEFF'; // BOM for Excel
        // CSV Headers
        csv += [
            'N° Répertoire',
            'N° DUM',
            'Régime',
            'Client',
            'Shipper',
            'Fournisseur',
            'N° Dossier',
            'Devise',
            'Bureau',
            'Poids (kg)',
            'N° Colis',
            'Titre Transport',
            'N° Facture Douane',
            'Valeur Devise',
            'Valeur MAD',
            'Marques',
            'Date Facture',
            'Montant Facture'
        ].join(';') + '\n';
        rows.forEach(row => {
            csv += [
                esc(row.repertoire_number),
                esc(row.dum_number),
                esc(row.regime),
                esc(row.client),
                esc(row.shipper),
                esc(row.supplier),
                esc(row.dossier_number),
                esc(row.devise),
                esc(row.bureau),
                num(row.poids),
                esc(row.colis_number),
                esc(row.transport_title),
                esc(row.facture_number),
                num(row.inv_value),
                num(row.mad_value),
                esc(row.marks),
                esc(row.facture_date),
                num(row.inv_amount)
            ].join(';') + '\n';
        });
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="registre_expeditions.csv"');
        return res.send(csv);
    }
    catch (err) {
        console.error('Error exporting shipping records CSV:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
