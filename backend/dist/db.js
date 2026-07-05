"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.initDb = initDb;
const pg_1 = __importDefault(require("pg"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const { Pool } = pg_1.default;
const connectionString = process.env.DATABASE_URL;
exports.pool = new Pool({
    connectionString,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});
async function checkAndFixInvoiceNumbers() {
    const client = await exports.pool.connect();
    try {
        // Select all invoices sorted by ID to verify sequential integrity
        const res = await client.query('SELECT id, number FROM invoices ORDER BY id ASC');
        const invoices = res.rows;
        for (let i = 0; i < invoices.length; i++) {
            const inv = invoices[i];
            // Expected format: 00202600001, 00202600002, etc.
            const expectedNum = `002026${String(i + 1).padStart(5, '0')}`;
            if (inv.number !== expectedNum) {
                console.log(`Fixing invoice ID ${inv.id} number from ${inv.number} to ${expectedNum}`);
                await client.query('UPDATE invoices SET number = $1 WHERE id = $2', [expectedNum, inv.id]);
            }
        }
    }
    catch (err) {
        console.error('Error in checkAndFixInvoiceNumbers:', err);
    }
    finally {
        client.release();
    }
}
async function initDb() {
    const client = await exports.pool.connect();
    try {
        console.log('Initializing PostgreSQL database tables...');
        // 1. Users table
        await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        // Ensure phone and address columns exist
        await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50) DEFAULT '';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS address VARCHAR(255) DEFAULT '';
    `);
        // 2. Clients table
        await client.query(`
      CREATE TABLE IF NOT EXISTS clients (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        ice VARCHAR(50),
        email VARCHAR(255),
        phone VARCHAR(50),
        address VARCHAR(255),
        city VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active'
      );
    `);
        // 3. Services table
        await client.query(`
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        unit VARCHAR(50),
        price NUMERIC DEFAULT 0,
        taxable BOOLEAN DEFAULT TRUE,
        tva_10 BOOLEAN DEFAULT FALSE,
        rg BOOLEAN DEFAULT FALSE,
        description TEXT,
        status VARCHAR(50) DEFAULT 'active'
      );
    `);
        // 4. Invoices table
        await client.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id SERIAL PRIMARY KEY,
        number VARCHAR(50) UNIQUE NOT NULL,
        date DATE DEFAULT CURRENT_DATE,
        client_id INT REFERENCES clients(id) ON DELETE SET NULL,
        client_name VARCHAR(255) NOT NULL,
        client_ice VARCHAR(50),
        amount NUMERIC DEFAULT 0,
        tax_regional NUMERIC DEFAULT 0,
        tva NUMERIC DEFAULT 0,
        tva_10 NUMERIC DEFAULT 0,
        tva_transport NUMERIC DEFAULT 0,
        total_ttc NUMERIC DEFAULT 0,
        status VARCHAR(50) DEFAULT 'pending',
        port_or_airport VARCHAR(50) DEFAULT 'Port',
        created_by_name VARCHAR(255),
        rg_percentage NUMERIC DEFAULT 3.0,
        tva_percentage NUMERIC DEFAULT 20.0
      );
    `);
        // 5. Invoice Items table
        await client.query(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id SERIAL PRIMARY KEY,
        invoice_id INT REFERENCES invoices(id) ON DELETE CASCADE,
        service VARCHAR(255) NOT NULL,
        quantity INT DEFAULT 1,
        price NUMERIC DEFAULT 0,
        total NUMERIC DEFAULT 0,
        taxable BOOLEAN DEFAULT TRUE,
        tva_10 BOOLEAN DEFAULT FALSE,
        rg BOOLEAN DEFAULT FALSE
      );
    `);
        // 6. Invoice References table
        await client.query(`
      CREATE TABLE IF NOT EXISTS invoice_references (
        invoice_id INT PRIMARY KEY REFERENCES invoices(id) ON DELETE CASCADE,
        dum VARCHAR(255),
        rtc VARCHAR(255),
        poids VARCHAR(255),
        bl VARCHAR(255),
        bureau VARCHAR(255)
      );
    `);
        // 7. Shipping Records table
        await client.query(`
      CREATE TABLE IF NOT EXISTS shipping_records (
        id SERIAL PRIMARY KEY,
        repertoire_number VARCHAR(100),
        dum_number VARCHAR(100),
        regime VARCHAR(100),
        client VARCHAR(255),
        shipper VARCHAR(255),
        supplier VARCHAR(255),
        dossier_number VARCHAR(100),
        devise VARCHAR(50),
        bureau VARCHAR(100),
        poids NUMERIC,
        colis_number VARCHAR(100),
        transport_title VARCHAR(255),
        facture_number VARCHAR(100),
        pdf_facture VARCHAR(255),
        pdf_bl VARCHAR(255),
        pdf_lta VARCHAR(255),
        pdf_cmr VARCHAR(255),
        inv_value NUMERIC,
        mad_value NUMERIC,
        marks VARCHAR(255),
        facture_date VARCHAR(100),
        inv_amount NUMERIC
      );
    `);
        // 8. Repertoire table
        await client.query(`
      CREATE TABLE IF NOT EXISTS repertoire (
        id SERIAL PRIMARY KEY,
        repertoire INT,
        dum VARCHAR(100),
        region INT,
        client VARCHAR(255),
        shipping VARCHAR(255),
        fournisseur VARCHAR(255),
        devise VARCHAR(50),
        bureau VARCHAR(100),
        poids NUMERIC,
        wd_clois VARCHAR(100),
        titre_transport VARCHAR(255)
      );
    `);
        // 9. System Settings table
        await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id INT PRIMARY KEY DEFAULT 1,
        rg_percentage NUMERIC DEFAULT 3.0,
        tva_percentage NUMERIC DEFAULT 20.0,
        CONSTRAINT single_row CHECK (id = 1)
      );
    `);
        // Seed default admin and user if users table is empty
        const userCount = await client.query('SELECT COUNT(*) FROM users');
        if (parseInt(userCount.rows[0].count) === 0) {
            console.log('Seeding default users...');
            const adminPass = await bcrypt_1.default.hash('admin', 10);
            const userPass = await bcrypt_1.default.hash('user123', 10);
            await client.query('INSERT INTO users (email, name, password, role) VALUES ($1, $2, $3, $4)', ['admin@excelclearance.com', 'Administrateur', adminPass, 'admin']);
            await client.query('INSERT INTO users (email, name, password, role) VALUES ($1, $2, $3, $4)', ['agent@excelclearance.com', 'Agent Commercial', userPass, 'user']);
        }
        // Seed default settings if empty
        const settingsCount = await client.query('SELECT COUNT(*) FROM system_settings');
        if (parseInt(settingsCount.rows[0].count) === 0) {
            console.log('Seeding default settings...');
            await client.query('INSERT INTO system_settings (id, rg_percentage, tva_percentage) VALUES (1, 3.0, 20.0)');
        }
        // Run invoice number checking
        await checkAndFixInvoiceNumbers();
        console.log('Database initialization completed.');
    }
    catch (err) {
        console.error('Database initialization failed:', err);
        throw err;
    }
    finally {
        client.release();
    }
}
