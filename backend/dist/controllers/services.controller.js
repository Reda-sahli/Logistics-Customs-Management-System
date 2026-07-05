"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getServices = getServices;
exports.createService = createService;
exports.updateService = updateService;
exports.deleteService = deleteService;
const db_1 = require("../db");
async function getServices(req, res) {
    const search = req.query.search || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const searchPattern = `%${search}%`;
        // No code column — search by name only
        const countRes = await db_1.pool.query('SELECT COUNT(*) FROM services WHERE name ILIKE $1', [searchPattern]);
        const totalItems = parseInt(countRes.rows[0].count);
        const servicesRes = await db_1.pool.query('SELECT * FROM services WHERE name ILIKE $1 ORDER BY id DESC LIMIT $2 OFFSET $3', [searchPattern, limit, offset]);
        return res.json({
            services: servicesRes.rows.map(row => ({
                ...row,
                price: parseFloat(row.price || '0'),
                taxable: !!row.taxable,
                tva_10: !!row.tva_10,
                rg: !!row.rg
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
        console.error('Error fetching services:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function createService(req, res) {
    const { name, category, price, taxable, tva_10, rg, description, status } = req.body;
    if (!name || !category) {
        return res.status(400).json({ error: 'Name and category are required' });
    }
    try {
        const insertRes = await db_1.pool.query(`INSERT INTO services (name, category, price, taxable, tva_10, rg, description, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING *`, [
            name,
            category,
            price || 0,
            taxable === undefined ? true : !!taxable,
            !!tva_10,
            !!rg,
            description || '',
            status || 'active'
        ]);
        const row = insertRes.rows[0];
        return res.status(201).json({
            ...row,
            price: parseFloat(row.price || '0'),
            taxable: !!row.taxable,
            tva_10: !!row.tva_10,
            rg: !!row.rg
        });
    }
    catch (err) {
        console.error('Error creating service:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function updateService(req, res) {
    const { id } = req.params;
    const { name, category, price, taxable, tva_10, rg, description, status } = req.body;
    if (!name || !category) {
        return res.status(400).json({ error: 'Name and category are required' });
    }
    try {
        const updateRes = await db_1.pool.query(`UPDATE services 
       SET name = $1, category = $2, price = $3, taxable = $4, tva_10 = $5, rg = $6, description = $7, status = $8 
       WHERE id = $9 
       RETURNING *`, [
            name,
            category,
            price || 0,
            taxable === undefined ? true : !!taxable,
            !!tva_10,
            !!rg,
            description || '',
            status || 'active',
            id
        ]);
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'Service not found' });
        }
        const row = updateRes.rows[0];
        return res.json({
            ...row,
            price: parseFloat(row.price || '0'),
            taxable: !!row.taxable,
            tva_10: !!row.tva_10,
            rg: !!row.rg
        });
    }
    catch (err) {
        console.error('Error updating service:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function deleteService(req, res) {
    const { id } = req.params;
    try {
        const deleteRes = await db_1.pool.query('DELETE FROM services WHERE id = $1 RETURNING *', [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ error: 'Service not found' });
        }
        return res.json({ message: 'Service deleted successfully', service: deleteRes.rows[0] });
    }
    catch (err) {
        console.error('Error deleting service:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
