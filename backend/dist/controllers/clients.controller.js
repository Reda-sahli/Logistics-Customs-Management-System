"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClients = getClients;
exports.createClient = createClient;
exports.updateClient = updateClient;
exports.deleteClient = deleteClient;
exports.getClientActivity = getClientActivity;
exports.exportClientCSV = exportClientCSV;
const db_1 = require("../db");
async function getClients(req, res) {
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const searchPattern = `%${search}%`;
        // Total count query — no code column
        const countRes = await db_1.pool.query('SELECT COUNT(*) FROM clients WHERE name ILIKE $1 OR ice ILIKE $1', [searchPattern]);
        const totalItems = parseInt(countRes.rows[0].count);
        // Paginated list query — no code column
        const clientsRes = await db_1.pool.query(`SELECT c.*, 
        (SELECT COUNT(*) FROM invoices i WHERE i.client_id = c.id) as "totalInvoices" 
       FROM clients c 
       WHERE c.name ILIKE $1 OR c.ice ILIKE $1 
       ORDER BY c.id DESC 
       LIMIT $2 OFFSET $3`, [searchPattern, limit, offset]);
        return res.json({
            clients: clientsRes.rows.map(row => ({
                ...row,
                totalInvoices: parseInt(row.totalInvoices || '0')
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
        console.error('Error fetching clients:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function createClient(req, res) {
    const { name, ice, email, phone, address, city, status } = req.body;
    if (!name) {
        return res.status(400).json({ error: 'Name is required' });
    }
    try {
        const insertRes = await db_1.pool.query(`INSERT INTO clients (name, ice, email, phone, address, city, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING *`, [name, ice || null, email || '', phone || '', address || '', city || '', status || 'active']);
        return res.status(201).json(insertRes.rows[0]);
    }
    catch (err) {
        console.error('Error creating client:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function updateClient(req, res) {
    const { id } = req.params;
    const { name, ice, email, phone, address, city, status } = req.body;
    if (!name) {
        return res.status(400).json({ error: 'Name is required' });
    }
    try {
        const updateRes = await db_1.pool.query(`UPDATE clients 
       SET name = $1, ice = $2, email = $3, phone = $4, address = $5, city = $6, status = $7 
       WHERE id = $8 
       RETURNING *`, [name, ice || null, email || '', phone || '', address || '', city || '', status || 'active', id]);
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        return res.json(updateRes.rows[0]);
    }
    catch (err) {
        console.error('Error updating client:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function deleteClient(req, res) {
    const { id } = req.params;
    try {
        const deleteRes = await db_1.pool.query('DELETE FROM clients WHERE id = $1 RETURNING *', [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        return res.json({ message: 'Client deleted successfully', client: deleteRes.rows[0] });
    }
    catch (err) {
        console.error('Error deleting client:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getClientActivity(req, res) {
    const { id } = req.params;
    const period = req.query.period || 'all'; // all, 3months, 1year
    try {
        const clientRes = await db_1.pool.query('SELECT * FROM clients WHERE id = $1', [id]);
        if (clientRes.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        const client = clientRes.rows[0];
        let dateFilter = '';
        if (period === '3months') {
            dateFilter = "AND date >= NOW() - INTERVAL '3 months'";
        }
        else if (period === '1year') {
            dateFilter = "AND date >= NOW() - INTERVAL '1 year'";
        }
        const invoicesRes = await db_1.pool.query(`SELECT * FROM invoices WHERE client_id = $1 ${dateFilter} ORDER BY date DESC, number DESC`, [id]);
        const invoices = invoicesRes.rows;
        const totalInvoices = invoices.length;
        const totalCaTTC = invoices.reduce((sum, inv) => sum + parseFloat(inv.total_ttc || 0), 0);
        const paidCount = invoices.filter(inv => inv.status === 'paid').length;
        const pendingCount = invoices.filter(inv => inv.status === 'pending').length;
        const overdueCount = invoices.filter(inv => inv.status === 'overdue').length;
        return res.json({
            client,
            summary: {
                totalInvoices,
                totalCaTTC,
                paidCount,
                pendingCount,
                overdueCount
            },
            invoices
        });
    }
    catch (err) {
        console.error('Error fetching client activity:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function exportClientCSV(req, res) {
    const { id } = req.params;
    try {
        const clientRes = await db_1.pool.query('SELECT * FROM clients WHERE id = $1', [id]);
        if (clientRes.rows.length === 0) {
            return res.status(404).json({ error: 'Client not found' });
        }
        const client = clientRes.rows[0];
        const invoicesRes = await db_1.pool.query('SELECT * FROM invoices WHERE client_id = $1 ORDER BY date DESC, number DESC', [id]);
        const invoices = invoicesRes.rows;
        // Build CSV content
        let csvContent = '\uFEFF';
        csvContent += 'Rapport d\'activité client : ' + client.name + '\n';
        csvContent += 'ICE : ' + (client.ice || 'N/A') + ';Email : ' + client.email + ';Téléphone : ' + client.phone + ';Ville : ' + client.city + '\n\n';
        csvContent += 'Numéro Facture;Date;Montant HT (MAD);Taxe Régionale (MAD);TVA 20% (MAD);TVA 10% (MAD);Total TTC (MAD);Statut\n';
        invoices.forEach(inv => {
            csvContent += `${inv.number};${inv.date ? new Date(inv.date).toISOString().split('T')[0] : ''};${inv.amount};${inv.tax_regional};${inv.tva};${inv.tva_10 || 0};${inv.total_ttc};${inv.status}\n`;
        });
        const safeClientName = client.name.replace(/[^a-zA-Z0-9_-]/g, '_');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="historique_${safeClientName}.csv"`);
        return res.send(csvContent);
    }
    catch (err) {
        console.error('Error exporting client activity CSV:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
