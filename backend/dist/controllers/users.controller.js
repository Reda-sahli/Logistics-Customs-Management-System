"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsers = getUsers;
exports.createUser = createUser;
exports.updateUser = updateUser;
exports.patchUserRole = patchUserRole;
exports.deleteUser = deleteUser;
const bcrypt_1 = __importDefault(require("bcrypt"));
const db_1 = require("../db");
async function getUsers(req, res) {
    try {
        const usersRes = await db_1.pool.query('SELECT id, name, email, role, phone, address, is_active, created_at FROM users ORDER BY id ASC');
        return res.json(usersRes.rows.map(row => ({
            ...row,
            is_active: !!row.is_active
        })));
    }
    catch (err) {
        console.error('Error fetching users:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function createUser(req, res) {
    const { name, email, password, role, phone, address } = req.body;
    if (!name || !email || !password || !role) {
        return res.status(400).json({ error: 'Name, email, password, and role are required' });
    }
    try {
        // Check if email already exists
        const emailCheck = await db_1.pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const insertRes = await db_1.pool.query(`INSERT INTO users (name, email, password, role, phone, address, is_active) 
       VALUES ($1, $2, $3, $4, $5, $6, TRUE) 
       RETURNING id, name, email, role, phone, address, is_active, created_at`, [name, email, hashedPassword, role, phone || '', address || '']);
        return res.status(201).json(insertRes.rows[0]);
    }
    catch (err) {
        console.error('Error creating user:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function updateUser(req, res) {
    const { id } = req.params;
    const { name, email, password, role, phone, address, is_active } = req.body;
    if (!name || !email || !role) {
        return res.status(400).json({ error: 'Name, email, and role are required' });
    }
    try {
        // Check if email belongs to another user
        const emailCheck = await db_1.pool.query('SELECT id FROM users WHERE email = $1 AND id <> $2', [email, id]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Email already registered to another user' });
        }
        let updateRes;
        const isActiveVal = is_active === undefined ? true : !!is_active;
        if (password) {
            const hashedPassword = await bcrypt_1.default.hash(password, 10);
            updateRes = await db_1.pool.query(`UPDATE users 
         SET name = $1, email = $2, password = $3, role = $4, phone = $5, address = $6, is_active = $7 
         WHERE id = $8 
         RETURNING id, name, email, role, phone, address, is_active, created_at`, [name, email, hashedPassword, role, phone || '', address || '', isActiveVal, id]);
        }
        else {
            updateRes = await db_1.pool.query(`UPDATE users 
         SET name = $1, email = $2, role = $3, phone = $4, address = $5, is_active = $6 
         WHERE id = $7 
         RETURNING id, name, email, role, phone, address, is_active, created_at`, [name, email, role, phone || '', address || '', isActiveVal, id]);
        }
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        return res.json(updateRes.rows[0]);
    }
    catch (err) {
        console.error('Error updating user:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function patchUserRole(req, res) {
    const { id } = req.params;
    const { role } = req.body;
    if (!role || !['admin', 'user'].includes(role)) {
        return res.status(400).json({ error: 'A valid role (admin or user) is required' });
    }
    // Prevent admin from changing their own role
    if (req.user && req.user.id === parseInt(id)) {
        return res.status(400).json({ error: 'You cannot change your own role' });
    }
    try {
        const updateRes = await db_1.pool.query(`UPDATE users SET role = $1 WHERE id = $2
       RETURNING id, name, email, role, phone, address, is_active, created_at`, [role, id]);
        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        return res.json(updateRes.rows[0]);
    }
    catch (err) {
        console.error('Error patching user role:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
async function deleteUser(req, res) {
    const { id } = req.params;
    if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    if (parseInt(id) === req.user.id) {
        return res.status(400).json({ error: 'You cannot delete your own account' });
    }
    try {
        const deleteRes = await db_1.pool.query('DELETE FROM users WHERE id = $1 RETURNING id, name, email', [id]);
        if (deleteRes.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        return res.json({ message: 'User deleted successfully', user: deleteRes.rows[0] });
    }
    catch (err) {
        console.error('Error deleting user:', err);
        return res.status(500).json({ error: 'Server error' });
    }
}
