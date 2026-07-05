"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvoices = getInvoices;
exports.getNextInvoiceNumber = getNextInvoiceNumber;
exports.getInvoiceById = getInvoiceById;
exports.createInvoice = createInvoice;
exports.updateInvoice = updateInvoice;
exports.patchInvoiceStatus = patchInvoiceStatus;
exports.deleteInvoice = deleteInvoice;
const db_1 = require("../db");
async function getInvoices(req, res) {
    const search = req.query.search || '';
    const status = req.query.status || '';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const searchPattern = `%${search}%`;
        let queryParams = [searchPattern];
        let queryConditions = '(number ILIKE $1 OR client_name ILIKE $1 OR client_ice ILIKE $1)';
        if (status) {
            queryParams.push(status);
            queryConditions += ` AND status = $${queryParams.length}`;
        }
        // Total count query
        const countRes = await db_1.pool.query(`SELECT COUNT(*) FROM invoices WHERE ${queryConditions}`, queryParams);
        const totalItems = parseInt(countRes.rows[0].count);
        // List query with sorting
        const listQuery = `
      SELECT * FROM invoices 
      WHERE ${queryConditions} 
      ORDER BY date DESC, number DESC 
      LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
    `;
        const invoicesRes = await db_1.pool.query(listQuery, [...queryParams, limit, offset]);
        return res.json({
            invoices: invoicesRes.rows.map(row => ({
                ...row,
                amount: parseFloat(row.amount || '0'),
                tax_regional: parseFloat(row.tax_regional || '0'),
                tva: parseFloat(row.tva || '0'),
                tva_10: parseFloat(row.tva_10 || '0'),
                tva_transport: parseFloat(row.tva_transport || '0'),
                total_ttc: parseFloat(row.total_ttc || '0'),
                rg_percentage: parseFloat(row.rg_percentage || '3.0'),
                tva_percentage: parseFloat(row.tva_percentage || '20.0')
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
        console.error('Error fetching invoices:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getNextInvoiceNumber(req, res) {
    try {
        const lastRes = await db_1.pool.query("SELECT number FROM invoices WHERE number LIKE '002026%' ORDER BY id DESC LIMIT 1");
        let nextNumber = '00202600001';
        if (lastRes.rows.length > 0) {
            const lastNum = lastRes.rows[0].number;
            const prefix = lastNum.substring(0, 6);
            const suffix = lastNum.substring(6);
            const next = parseInt(suffix) + 1;
            nextNumber = prefix + String(next).padStart(suffix.length, '0');
        }
        return res.json({ number: nextNumber });
    }
    catch (err) {
        console.error('Error getting next invoice number:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function getInvoiceById(req, res) {
    const { id } = req.params;
    try {
        const invoiceRes = await db_1.pool.query('SELECT * FROM invoices WHERE id = $1', [id]);
        if (invoiceRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        const invoice = invoiceRes.rows[0];
        // Fetch items
        const itemsRes = await db_1.pool.query('SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id ASC', [id]);
        // Fetch references
        const refsRes = await db_1.pool.query('SELECT * FROM invoice_references WHERE invoice_id = $1', [id]);
        return res.json({
            invoice: {
                ...invoice,
                amount: parseFloat(invoice.amount || '0'),
                tax_regional: parseFloat(invoice.tax_regional || '0'),
                tva: parseFloat(invoice.tva || '0'),
                tva_10: parseFloat(invoice.tva_10 || '0'),
                tva_transport: parseFloat(invoice.tva_transport || '0'),
                total_ttc: parseFloat(invoice.total_ttc || '0'),
                rg_percentage: parseFloat(invoice.rg_percentage || '3.0'),
                tva_percentage: parseFloat(invoice.tva_percentage || '20.0')
            },
            items: itemsRes.rows.map(item => ({
                ...item,
                price: parseFloat(item.price || '0'),
                total: parseFloat(item.total || '0'),
                taxable: !!item.taxable,
                tva_10: !!item.tva_10,
                rg: !!item.rg
            })),
            references: refsRes.rows[0] || { invoice_id: id, dum: '', rtc: '', poids: '', bl: '', bureau: '' }
        });
    }
    catch (err) {
        console.error('Error fetching invoice by ID:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function createInvoice(req, res) {
    const { number: customNumber, date, client_id, client_name, client_ice, status, port_or_airport, rg_percentage, tva_percentage, items, references } = req.body;
    if (!client_name || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Client name and invoice items are required' });
    }
    const client = await db_1.pool.connect();
    try {
        await client.query('BEGIN');
        // 1. Determine invoice number
        let newNumber;
        if (customNumber && customNumber.trim()) {
            // Use the user-supplied number
            newNumber = customNumber.trim();
        }
        else {
            // Auto-generate sequential number
            newNumber = '00202600001';
            const lastInvoiceRes = await client.query("SELECT number FROM invoices WHERE number LIKE '002026%' ORDER BY id DESC LIMIT 1");
            if (lastInvoiceRes.rows.length > 0) {
                const lastNumStr = lastInvoiceRes.rows[0].number;
                const prefix = lastNumStr.substring(0, 6);
                const suffix = lastNumStr.substring(6);
                const nextSuffixVal = parseInt(suffix) + 1;
                const nextSuffix = String(nextSuffixVal).padStart(suffix.length, '0');
                newNumber = prefix + nextSuffix;
            }
        }
        // 2. Fetch default settings if percentages are not provided
        let finalRgPct = parseFloat(rg_percentage);
        let finalTvaPct = parseFloat(tva_percentage);
        if (isNaN(finalRgPct) || isNaN(finalTvaPct)) {
            const settingsRes = await client.query('SELECT * FROM system_settings WHERE id = 1');
            if (settingsRes.rows.length > 0) {
                if (isNaN(finalRgPct))
                    finalRgPct = parseFloat(settingsRes.rows[0].rg_percentage || '3.0');
                if (isNaN(finalTvaPct))
                    finalTvaPct = parseFloat(settingsRes.rows[0].tva_percentage || '20.0');
            }
            else {
                if (isNaN(finalRgPct))
                    finalRgPct = 3.0;
                if (isNaN(finalTvaPct))
                    finalTvaPct = 20.0;
            }
        }
        // 3. Tax calculations
        let amountHT = 0;
        let rgBase = 0;
        let tva20Base = 0;
        let tva10Base = 0;
        const itemsToInsert = [];
        items.forEach((item) => {
            const quantity = parseInt(item.quantity) || 0;
            const price = parseFloat(item.price) || 0;
            const total = quantity * price;
            amountHT += total;
            if (item.rg) {
                rgBase += total;
            }
            if (item.taxable) {
                if (item.tva_10) {
                    tva10Base += total;
                }
                else {
                    tva20Base += total;
                }
            }
            itemsToInsert.push({
                service: item.service,
                quantity,
                price,
                total,
                taxable: !!item.taxable,
                tva_10: !!item.tva_10,
                rg: !!item.rg
            });
        });
        const taxRegional = rgBase * (finalRgPct / 100);
        const tva20 = tva20Base * (finalTvaPct / 100);
        const tva10 = tva10Base * 0.10;
        const totalTTC = amountHT + taxRegional + tva20 + tva10;
        // 4. Insert invoice header
        const createdBy = req.user?.name || 'Système';
        const insertInvRes = await client.query(`INSERT INTO invoices (
        number, date, client_id, client_name, client_ice, amount, 
        tax_regional, tva, tva_10, tva_transport, total_ttc, status, 
        port_or_airport, created_by_name, rg_percentage, tva_percentage
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) 
      RETURNING *`, [
            newNumber,
            date || new Date().toISOString().split('T')[0],
            client_id || null,
            client_name,
            client_ice || null,
            amountHT,
            taxRegional,
            tva20,
            tva10,
            0, // tva_transport
            totalTTC,
            status || 'pending',
            port_or_airport || 'Port',
            createdBy,
            finalRgPct,
            finalTvaPct
        ]);
        const invoiceId = insertInvRes.rows[0].id;
        // 5. Insert items
        for (const item of itemsToInsert) {
            await client.query(`INSERT INTO invoice_items (invoice_id, service, quantity, price, total, taxable, tva_10, rg) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [invoiceId, item.service, item.quantity, item.price, item.total, item.taxable, item.tva_10, item.rg]);
        }
        // 6. Insert references
        const refs = references || {};
        await client.query(`INSERT INTO invoice_references (invoice_id, dum, rtc, poids, bl, bureau) 
       VALUES ($1, $2, $3, $4, $5, $6)`, [invoiceId, refs.dum || '', refs.rtc || '', refs.poids || '', refs.bl || '', refs.bureau || '']);
        await client.query('COMMIT');
        return res.status(201).json({
            invoice: insertInvRes.rows[0],
            message: 'Invoice created successfully'
        });
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('Error creating invoice:', err);
        return res.status(500).json({ error: 'Server error' });
    }
    finally {
        client.release();
    }
}
async function updateInvoice(req, res) {
    const { id } = req.params;
    const { date, client_id, client_name, client_ice, status, port_or_airport, rg_percentage, tva_percentage, items, references } = req.body;
    if (!client_name || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Client name and invoice items are required' });
    }
    const client = await db_1.pool.connect();
    try {
        await client.query('BEGIN');
        // Check if invoice exists
        const checkRes = await client.query('SELECT * FROM invoices WHERE id = $1', [id]);
        if (checkRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Invoice not found' });
        }
        // 2. Fetch default settings if percentages are not provided
        let finalRgPct = parseFloat(rg_percentage);
        let finalTvaPct = parseFloat(tva_percentage);
        if (isNaN(finalRgPct) || isNaN(finalTvaPct)) {
            const settingsRes = await client.query('SELECT * FROM system_settings WHERE id = 1');
            if (settingsRes.rows.length > 0) {
                if (isNaN(finalRgPct))
                    finalRgPct = parseFloat(settingsRes.rows[0].rg_percentage || '3.0');
                if (isNaN(finalTvaPct))
                    finalTvaPct = parseFloat(settingsRes.rows[0].tva_percentage || '20.0');
            }
            else {
                if (isNaN(finalRgPct))
                    finalRgPct = 3.0;
                if (isNaN(finalTvaPct))
                    finalTvaPct = 20.0;
            }
        }
        // 3. Tax calculations
        let amountHT = 0;
        let rgBase = 0;
        let tva20Base = 0;
        let tva10Base = 0;
        const itemsToInsert = [];
        items.forEach((item) => {
            const quantity = parseInt(item.quantity) || 0;
            const price = parseFloat(item.price) || 0;
            const total = quantity * price;
            amountHT += total;
            if (item.rg) {
                rgBase += total;
            }
            if (item.taxable) {
                if (item.tva_10) {
                    tva10Base += total;
                }
                else {
                    tva20Base += total;
                }
            }
            itemsToInsert.push({
                service: item.service,
                quantity,
                price,
                total,
                taxable: !!item.taxable,
                tva_10: !!item.tva_10,
                rg: !!item.rg
            });
        });
        const taxRegional = rgBase * (finalRgPct / 100);
        const tva20 = tva20Base * (finalTvaPct / 100);
        const tva10 = tva10Base * 0.10;
        const totalTTC = amountHT + taxRegional + tva20 + tva10;
        // 4. Update header
        const updateInvRes = await client.query(`UPDATE invoices 
       SET date = $1, client_id = $2, client_name = $3, client_ice = $4, amount = $5, 
           tax_regional = $6, tva = $7, tva_10 = $8, total_ttc = $9, status = $10, 
           port_or_airport = $11, rg_percentage = $12, tva_percentage = $13 
       WHERE id = $14 
       RETURNING *`, [
            date,
            client_id || null,
            client_name,
            client_ice || null,
            amountHT,
            taxRegional,
            tva20,
            tva10,
            totalTTC,
            status,
            port_or_airport || 'Port',
            finalRgPct,
            finalTvaPct,
            id
        ]);
        // 5. Delete and re-insert items
        await client.query('DELETE FROM invoice_items WHERE invoice_id = $1', [id]);
        for (const item of itemsToInsert) {
            await client.query(`INSERT INTO invoice_items (invoice_id, service, quantity, price, total, taxable, tva_10, rg) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, item.service, item.quantity, item.price, item.total, item.taxable, item.tva_10, item.rg]);
        }
        // 6. Update references
        const refs = references || {};
        await client.query('DELETE FROM invoice_references WHERE invoice_id = $1', [id]);
        await client.query(`INSERT INTO invoice_references (invoice_id, dum, rtc, poids, bl, bureau) 
       VALUES ($1, $2, $3, $4, $5, $6)`, [id, refs.dum || '', refs.rtc || '', refs.poids || '', refs.bl || '', refs.bureau || '']);
        await client.query('COMMIT');
        return res.json({
            invoice: updateInvRes.rows[0],
            message: 'Invoice updated successfully'
        });
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('Error updating invoice:', err);
        return res.status(500).json({ error: 'Server error' });
    }
    finally {
        client.release();
    }
}
async function patchInvoiceStatus(req, res) {
    const { id } = req.params;
    const { status } = req.body;
    if (!status) {
        return res.status(400).json({ error: 'Status is required' });
    }
    try {
        const updateRes = await db_1.pool.query('UPDATE invoices SET status = $1 WHERE id = $2 RETURNING *', [status, id]);
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        return res.json(updateRes.rows[0]);
    }
    catch (err) {
        console.error('Error patching invoice status:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function deleteInvoice(req, res) {
    const { id } = req.params;
    try {
        const deleteRes = await db_1.pool.query('DELETE FROM invoices WHERE id = $1 RETURNING *', [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        return res.json({ message: 'Invoice deleted successfully', invoice: deleteRes.rows[0] });
    }
    catch (err) {
        console.error('Error deleting invoice:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
