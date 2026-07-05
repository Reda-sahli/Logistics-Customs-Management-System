"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRepertoires = getRepertoires;
exports.createRepertoire = createRepertoire;
exports.updateRepertoire = updateRepertoire;
exports.deleteRepertoire = deleteRepertoire;
exports.exportRepertoireCSV = exportRepertoireCSV;
const db_1 = require("../db");
async function getRepertoires(req, res) {
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const searchPattern = `%${search}%`;
        const countRes = await db_1.pool.query(`SELECT COUNT(*) FROM repertoire 
       WHERE client ILIKE $1 OR dum ILIKE $1 OR shipping ILIKE $1 OR fournisseur ILIKE $1 OR titre_transport ILIKE $1`, [searchPattern]);
        const totalItems = parseInt(countRes.rows[0].count);
        const dataRes = await db_1.pool.query(`SELECT * FROM repertoire 
       WHERE client ILIKE $1 OR dum ILIKE $1 OR shipping ILIKE $1 OR fournisseur ILIKE $1 OR titre_transport ILIKE $1 
       ORDER BY id DESC LIMIT $2 OFFSET $3`, [searchPattern, limit, offset]);
        return res.json({
            repertoires: dataRes.rows.map(row => ({
                ...row,
                repertoire: parseInt(row.repertoire || '0'),
                region: parseInt(row.region || '0'),
                poids: parseFloat(row.poids || '0')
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
        console.error('Error fetching repertoires:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function createRepertoire(req, res) {
    const { repertoire, dum, region, client, shipping, fournisseur, devise, bureau, poids, wd_clois, titre_transport } = req.body;
    try {
        const insertRes = await db_1.pool.query(`INSERT INTO repertoire (repertoire, dum, region, client, shipping, fournisseur, devise, bureau, poids, wd_clois, titre_transport) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
       RETURNING *`, [
            repertoire || null,
            dum || '',
            region || null,
            client || '',
            shipping || '',
            fournisseur || '',
            devise || 'MAD',
            bureau || '',
            poids || 0,
            wd_clois || '',
            titre_transport || ''
        ]);
        return res.status(201).json(insertRes.rows[0]);
    }
    catch (err) {
        console.error('Error creating repertoire:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function updateRepertoire(req, res) {
    const { id } = req.params;
    const { repertoire, dum, region, client, shipping, fournisseur, devise, bureau, poids, wd_clois, titre_transport } = req.body;
    try {
        const updateRes = await db_1.pool.query(`UPDATE repertoire 
       SET repertoire = $1, dum = $2, region = $3, client = $4, shipping = $5, fournisseur = $6, devise = $7, bureau = $8, poids = $9, wd_clois = $10, titre_transport = $11 
       WHERE id = $12 
       RETURNING *`, [
            repertoire || null,
            dum || '',
            region || null,
            client || '',
            shipping || '',
            fournisseur || '',
            devise || 'MAD',
            bureau || '',
            poids || 0,
            wd_clois || '',
            titre_transport || '',
            id
        ]);
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'Repertoire not found' });
        }
        return res.json(updateRes.rows[0]);
    }
    catch (err) {
        console.error('Error updating repertoire:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function deleteRepertoire(req, res) {
    const { id } = req.params;
    try {
        const deleteRes = await db_1.pool.query('DELETE FROM repertoire WHERE id = $1 RETURNING *', [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ error: 'Repertoire not found' });
        }
        return res.json({ message: 'Repertoire deleted successfully', repertoire: deleteRes.rows[0] });
    }
    catch (err) {
        console.error('Error deleting repertoire:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function exportRepertoireCSV(req, res) {
    const search = req.query.search || '';
    try {
        let query = 'SELECT * FROM repertoire ORDER BY id DESC';
        let params = [];
        if (search) {
            const searchPattern = `%${search}%`;
            query = `SELECT * FROM repertoire 
               WHERE client ILIKE $1 OR dum ILIKE $1 OR shipping ILIKE $1 OR fournisseur ILIKE $1 OR titre_transport ILIKE $1 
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
            'Région',
            'Client',
            'Shipping Line',
            'Fournisseur',
            'Devise',
            'Bureau',
            'Poids (kg)',
            'WD Clois',
            'Titre Transport'
        ].join(';') + '\n';
        rows.forEach(row => {
            csv += [
                row.repertoire ?? '',
                esc(row.dum),
                row.region ?? '',
                esc(row.client),
                esc(row.shipping),
                esc(row.fournisseur),
                esc(row.devise),
                esc(row.bureau),
                num(row.poids),
                esc(row.wd_clois),
                esc(row.titre_transport)
            ].join(';') + '\n';
        });
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="repertoire_standard.csv"');
        return res.send(csv);
    }
    catch (err) {
        console.error('Error exporting repertoire CSV:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
